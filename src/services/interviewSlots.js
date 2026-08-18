import { supabase } from '../lib/supabase'

/**
 * Computes slot start times (HH:MM) between startTime and endTime, stepping
 * by durationMinutes, skipping any time whose slot would overlap a break.
 */
export function computeSlotTimes(startTime, endTime, durationMinutes, breaks = []) {
  const toMinutes = (t) => {
    const [h, m] = t.split(':').map(Number)
    return h * 60 + m
  }
  const toTime = (mins) => {
    const h = Math.floor(mins / 60)
      .toString()
      .padStart(2, '0')
    const m = (mins % 60).toString().padStart(2, '0')
    return `${h}:${m}`
  }

  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
    return []
  }

  const start = toMinutes(startTime)
  const end = toMinutes(endTime)
  const breakRanges = breaks
    .filter((b) => b.start && b.end && toMinutes(b.start) < toMinutes(b.end))
    .map((b) => [toMinutes(b.start), toMinutes(b.end)])

  const times = []
  for (let t = start; t + durationMinutes <= end; t += durationMinutes) {
    const slotEnd = t + durationMinutes
    const overlapsBreak = breakRanges.some(([bs, be]) => t < be && slotEnd > bs)
    if (!overlapsBreak) times.push(toTime(t))
  }
  return times
}

/**
 * Generates interview slots for a date across one or more panels.
 * Clears any existing UNASSIGNED slots for that date first (regenerate-safe —
 * RLS only allows deleting slots with no candidate assigned, so an
 * already-booked slot can never be wiped by this).
 */
export async function generateSlots({ date, startTime, endTime, durationMinutes, breaks, panels }) {
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) {
    throw new Error('Duration must be greater than 0 minutes.')
  }

  const names = panels.map((p) => p.name.trim())
  if (names.some((n) => !n)) {
    throw new Error('Every panel needs a name.')
  }
  const lowerNames = names.map((n) => n.toLowerCase())
  if (new Set(lowerNames).size !== lowerNames.length) {
    throw new Error('Panel names must be unique.')
  }

  const times = computeSlotTimes(startTime, endTime, durationMinutes, breaks)
  if (times.length === 0) {
    throw new Error('No slots fit in that time range — check the start/end time, duration, and breaks.')
  }

  const { error: deleteError } = await supabase
    .from('interview_slots')
    .delete()
    .eq('interview_date', date)
    .is('application_id', null)
  if (deleteError) throw deleteError

  const rows = panels.flatMap((panel) =>
    times.map((time) => ({
      interview_date: date,
      slot_time: time,
      panel: panel.name.trim(),
      interviewer: panel.interviewer || null,
      venue: panel.venue || null,
      meeting_link: panel.meetingLink || null,
    }))
  )

  const { data, error } = await supabase.from('interview_slots').insert(rows).select()
  if (error) {
    if (error.code === '23505') {
      throw new Error(
        'Some of these slots already exist for this date — another admin may have generated slots for the same date/panel/time just now. Refresh and try again.'
      )
    }
    throw error
  }
  return data
}

/**
 * Lists all slots for a given date, ordered by panel then time.
 */
export async function listSlotsForDate(date) {
  const { data, error } = await supabase
    .from('interview_slots')
    .select('*')
    .eq('interview_date', date)
    .order('panel', { ascending: true })
    .order('slot_time', { ascending: true })

  if (error) throw error
  return data
}

/**
 * Lists all slots for a date along with the assigned candidate's
 * candidate_id/full_name/status (if any), for the manual editing table.
 */
export async function listSlotsForDateWithCandidates(date) {
  const { data, error } = await supabase
    .from('interview_slots')
    .select('*, applications(id, candidate_id, full_name, status)')
    .eq('interview_date', date)
    .order('panel', { ascending: true })
    .order('slot_time', { ascending: true })

  if (error) throw error
  return data
}

/**
 * Lists every slot across all dates, with the assigned candidate's
 * candidate_id/full_name/status (if any), for the dashboard overview.
 */
export async function listAllSlots() {
  const { data, error } = await supabase
    .from('interview_slots')
    .select('*, applications(id, candidate_id, full_name, status)')
    .order('interview_date', { ascending: true })
    .order('panel', { ascending: true })
    .order('slot_time', { ascending: true })

  if (error) throw error
  return data
}

// Statuses considered "eligible for interview" by default. Rejected and
// Waitlisted are deliberately excluded — the admin can still tick them by
// hand, but they never get auto-selected.
export const DEFAULT_ELIGIBLE_STATUSES = ['Interview']

/**
 * Lists candidates who don't yet have an interview slot assigned to them
 * (on any date), for the auto-assign picker.
 */
export async function listUnscheduledCandidates() {
  const { data, error } = await supabase
    .from('applications')
    .select(
      'id, candidate_id, full_name, email, status, department_pref_1, department_pref_2, department_pref_3, interview_slots(id)'
    )
    .order('created_at', { ascending: true })

  if (error) throw error
  return data
    .filter((c) => !c.interview_slots || c.interview_slots.length === 0)
    .map(({ interview_slots: _interviewSlots, ...c }) => c)
}

/**
 * Computes a proposed candidate → slot assignment (no DB writes). Balances
 * load across panels round-robin, and skips a slot if its interviewer is
 * already holding another slot at that exact time (guards against the same
 * interviewer being typed into two panels for the same time by mistake).
 */
export function proposeAssignment(candidates, unassignedSlots) {
  const byPanel = {}
  for (const s of unassignedSlots) {
    byPanel[s.panel] = byPanel[s.panel] || []
    byPanel[s.panel].push(s)
  }
  const panelNames = Object.keys(byPanel).sort()
  for (const p of panelNames) byPanel[p].sort((a, b) => a.slot_time.localeCompare(b.slot_time))

  const pointers = Object.fromEntries(panelNames.map((p) => [p, 0]))
  const interviewerBusyAtTime = new Set()

  const assignments = []
  const unassignedCandidates = []
  let panelCursor = 0

  for (const candidate of candidates) {
    let assigned = false

    for (let attempt = 0; attempt < panelNames.length; attempt++) {
      const panel = panelNames[(panelCursor + attempt) % panelNames.length]
      const list = byPanel[panel]

      while (pointers[panel] < list.length) {
        const slot = list[pointers[panel]]
        const key = `${slot.interviewer || ''}|${slot.slot_time}`
        if (slot.interviewer && interviewerBusyAtTime.has(key)) {
          pointers[panel] += 1
          continue
        }
        pointers[panel] += 1
        interviewerBusyAtTime.add(key)
        assignments.push({ candidate, slot })
        assigned = true
        break
      }

      if (assigned) {
        panelCursor = (panelCursor + attempt + 1) % panelNames.length
        break
      }
    }

    if (!assigned) unassignedCandidates.push(candidate)
  }

  return { assignments, unassignedCandidates }
}

/**
 * Updates a slot's own details (interviewer/venue/meeting link/time).
 * Leaves any assigned candidate untouched. Surfaces the unique
 * (interview_date, slot_time, panel) constraint as a friendly error if the
 * new time collides with another slot in the same panel.
 */
export async function updateSlotDetails(slotId, { interviewer, venue, meetingLink, slotTime }) {
  const { data, error } = await supabase
    .from('interview_slots')
    .update({
      interviewer: interviewer || null,
      venue: venue || null,
      meeting_link: meetingLink || null,
      ...(slotTime ? { slot_time: slotTime } : {}),
    })
    .eq('id', slotId)
    .select()
    .single()

  if (error) {
    if (error.code === '23505') {
      throw new Error('Another slot already exists for that panel at that time.')
    }
    if (error.code === 'PGRST116') {
      throw new Error('This slot no longer exists. Refresh and try again.')
    }
    throw error
  }
  return data
}

/**
 * Assigns a single candidate to a single empty slot, with conflict checks:
 *  - the slot must not already hold a candidate
 *  - the slot's interviewer must not already be interviewing someone else
 *    at that exact date/time (in a different panel)
 * The final write is still guarded with `.is('application_id', null)` so a
 * race between the check and the write can never silently overwrite someone.
 */
export async function assignCandidateToSlot(candidate, slotId) {
  const { data: current, error: fetchError } = await supabase
    .from('interview_slots')
    .select('id, application_id, interviewer, slot_time, interview_date, panel')
    .eq('id', slotId)
    .single()
  if (fetchError) {
    if (fetchError.code === 'PGRST116') {
      throw new Error('This slot no longer exists. Refresh and try again.')
    }
    throw fetchError
  }

  if (current.application_id) {
    throw new Error('This slot is already assigned to another candidate. Unassign it first.')
  }

  if (current.interviewer) {
    const { data: clashes, error: clashError } = await supabase
      .from('interview_slots')
      .select('id, panel')
      .eq('interview_date', current.interview_date)
      .eq('slot_time', current.slot_time)
      .eq('interviewer', current.interviewer)
      .not('application_id', 'is', null)
      .neq('id', current.id)
    if (clashError) throw clashError
    if (clashes.length > 0) {
      throw new Error(
        `${current.interviewer} is already interviewing another candidate at ${current.slot_time.slice(0, 5)} (${clashes[0].panel}).`
      )
    }
  }

  const { data, error } = await supabase
    .from('interview_slots')
    .update({ application_id: candidate.id, status: 'Scheduled' })
    .eq('id', slotId)
    .is('application_id', null)
    .select()
    .single()

  if (error) {
    if (error.code === 'PGRST116') {
      throw new Error('This slot was just taken by someone else. Refresh and try again.')
    }
    throw error
  }
  return data
}

/**
 * Clears a slot's assigned candidate, freeing both the slot and the
 * candidate up for reassignment elsewhere.
 */
export async function unassignSlot(slotId) {
  const { data, error } = await supabase
    .from('interview_slots')
    .update({ application_id: null })
    .eq('id', slotId)
    .select()
    .single()
  if (error) {
    if (error.code === 'PGRST116') {
      throw new Error('This slot no longer exists. Refresh and try again.')
    }
    throw error
  }
  return data
}

/**
 * Deletes an empty slot. RLS already restricts deletes to
 * application_id IS NULL rows; the explicit filter here just gives a
 * friendlier error than a raw RLS rejection.
 */
export async function deleteSlot(slotId) {
  const { error } = await supabase
    .from('interview_slots')
    .delete()
    .eq('id', slotId)
    .is('application_id', null)
  if (error) throw new Error('Could not delete slot — it may already have a candidate assigned.')
}

/**
 * Writes a previously-previewed assignment to Supabase. Each write is
 * guarded with `.is('application_id', null)` so a slot taken by a race
 * condition since the preview was computed is never silently overwritten.
 */
export async function confirmAssignment(assignments) {
  const results = await Promise.allSettled(
    assignments.map(({ candidate, slot }) =>
      supabase
        .from('interview_slots')
        .update({ application_id: candidate.id, status: 'Scheduled' })
        .eq('id', slot.id)
        .is('application_id', null)
        .select()
        .single()
        .then(({ error }) => {
          if (error) throw error
        })
    )
  )

  const failed = results.filter((r) => r.status === 'rejected').length
  return {
    succeeded: assignments.length - failed,
    failed,
    succeededAssignments: assignments.filter((_, index) => results[index].status === 'fulfilled'),
  }
}
