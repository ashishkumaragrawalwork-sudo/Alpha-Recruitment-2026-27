import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import {
  LogOut,
  Loader2,
  AlertCircle,
  Search,
  ArrowUp,
  ArrowDown,
  CalendarClock,
  Download,
  UserPlus,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import {
  listCandidates,
  listCandidatesForExport,
} from '../services/candidates'
import BulkEmailDialog from '../components/BulkEmailDialog'
import CreateWalkInCandidateDialog from '../components/CreateWalkInCandidateDialog'
import { DEPARTMENTS, STATUSES } from '../lib/constants'
import { calculateFinalScore, INTERVIEW_SCORE_MAX } from '../lib/scoring'
import { downloadExcel } from '../lib/exportFile'

function finalScoreOf(c) {
  return calculateFinalScore({
    interviewScore: c.interview_score,
  })
}

function formatSlot(slot) {
  if (!slot) return null
  const date = new Date(slot.interview_date).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
  return `${date} · ${slot.slot_time?.slice(0, 5)} · ${slot.panel}`
}

const STAT_DEFS = [
  { key: 'total', label: 'Total applications' },
  { key: 'Applied', label: 'Applied' },
  { key: 'Shortlisted', label: 'Shortlisted' },
  { key: 'Interview', label: 'Interview' },
  { key: 'Selected', label: 'Selected' },
  { key: 'Waitlisted', label: 'Waitlisted' },
  { key: 'Rejected', label: 'Rejected' },
]

const YEAR_OPTIONS = ['1st Year', '2nd Year']

const STATUS_STYLES = {
  Applied: 'bg-neutral-500/15 text-neutral-300',
  Shortlisted: 'bg-cyan-400/15 text-cyan-300',
  Interview: 'bg-violet-400/15 text-violet-300',
  Selected: 'bg-emerald-400/15 text-emerald-300',
  Waitlisted: 'bg-orange-400/15 text-orange-300',
  Rejected: 'bg-red-400/15 text-red-300',
}

const inputClass =
  'rounded-xl border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-sm text-neutral-100 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20'

function StatusBadge({ status }) {
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[status] || 'bg-neutral-500/15 text-neutral-300'}`}
    >
      {status}
    </span>
  )
}

function SortHeader({ label, field, sort, onSort }) {
  const active = sort.field === field
  return (
    <th
      className="cursor-pointer select-none px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-neutral-400 hover:text-neutral-200"
      onClick={() => onSort(field)}
    >
      <span className="inline-flex items-center gap-1">
        {label}
        {active &&
          (sort.direction === 'asc' ? (
            <ArrowUp className="h-3 w-3" />
          ) : (
            <ArrowDown className="h-3 w-3" />
          ))}
      </span>
    </th>
  )
}

const NESTED_EXPORT_FIELDS = new Set(['interview', 'slot', 'interviews', 'interview_slots'])

function exportHeaderLabel(key) {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function exportCellValue(value) {
  if (value === null || value === undefined) return ''
  if (Array.isArray(value)) return value.join(', ')
  if (typeof value === 'object') return JSON.stringify(value)
  return value
}

function buildCandidateExport(records) {
  const baseKeys = new Set()
  const interviewKeys = new Set()
  const slotKeys = new Set()

  records.forEach((candidate) => {
    Object.keys(candidate).forEach((key) => {
      if (!NESTED_EXPORT_FIELDS.has(key) && !key.startsWith('screening_')) baseKeys.add(key)
    })
    Object.keys(candidate.interview || {}).forEach((key) => interviewKeys.add(key))
    Object.keys(candidate.slot || {}).forEach((key) => slotKeys.add(key))
  })

  const preferredBaseKeys = [
    'id',
    'candidate_id',
    'full_name',
    'email',
    'phone',
    'college',
    'course',
    'year',
    'linkedin',
    'department_pref_1',
    'department_pref_2',
    'department_pref_3',
    'skills',
    'status',
    'created_at',
    'updated_at',
  ]
  const orderedBaseKeys = [
    ...preferredBaseKeys.filter((key) => baseKeys.has(key)),
    ...[...baseKeys].filter((key) => !preferredBaseKeys.includes(key)).sort(),
  ]
  const orderedInterviewKeys = [...interviewKeys].sort()
  const orderedSlotKeys = [...slotKeys].sort()
  const columns = [
    ...orderedBaseKeys.map((key) => ({ key, label: exportHeaderLabel(key) })),
    ...orderedInterviewKeys.map((key) => ({ key: `interview_${key}`, source: key, label: `Interview ${exportHeaderLabel(key)}` })),
    ...orderedSlotKeys.map((key) => ({ key: `slot_${key}`, source: key, label: `Interview Slot ${exportHeaderLabel(key)}` })),
  ]

  return {
    headers: columns.map((column) => column.label),
    rows: records.map((candidate) =>
      columns.map((column) => {
        if (column.key.startsWith('interview_')) return exportCellValue(candidate.interview?.[column.source])
        if (column.key.startsWith('slot_')) return exportCellValue(candidate.slot?.[column.source])
        return exportCellValue(candidate[column.key])
      })
    ),
  }
}

function Dashboard() {
  const { session } = useOutletContext()
  const navigate = useNavigate()

  const [candidates, setCandidates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [departmentFilter, setDepartmentFilter] = useState('All')
  const [yearFilter, setYearFilter] = useState('All')
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [bulkEmailOpen, setBulkEmailOpen] = useState(false)
  const [sort, setSort] = useState({ field: 'created_at', direction: 'desc' })
  const [exporting, setExporting] = useState(false)
  const [walkInDialogOpen, setWalkInDialogOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    listCandidates()
      .then((data) => {
        if (!cancelled) setCandidates(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load candidates.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const stats = useMemo(() => {
    const counts = { total: candidates.length }
    for (const s of STATUSES) counts[s] = 0
    for (const c of candidates) {
      if (counts[c.status] !== undefined) counts[c.status] += 1
    }
    return counts
  }, [candidates])

  const handleSort = (field) => {
    setSort((s) =>
      s.field === field
        ? { field, direction: s.direction === 'asc' ? 'desc' : 'asc' }
        : { field, direction: 'asc' }
    )
  }

  const visibleCandidates = useMemo(() => {
    const term = search.trim().toLowerCase()
    let rows = candidates.filter((c) => {
      const matchesSearch =
        !term ||
        c.full_name.toLowerCase().includes(term) ||
        c.candidate_id.toLowerCase().includes(term) ||
        String(c.phone || '').toLowerCase().includes(term)
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter
      const matchesDept =
        departmentFilter === 'All' ||
        c.department_pref_1 === departmentFilter ||
        c.department_pref_2 === departmentFilter ||
        c.department_pref_3 === departmentFilter
      const matchesYear = yearFilter === 'All' || c.year === yearFilter
      return matchesSearch && matchesStatus && matchesDept && matchesYear
    })

    rows = [...rows].sort((a, b) => {
      const { field, direction } = sort
      const dir = direction === 'asc' ? 1 : -1
      const av = field === 'final_score' ? (finalScoreOf(a) ?? -1) : (a[field] ?? '')
      const bv = field === 'final_score' ? (finalScoreOf(b) ?? -1) : (b[field] ?? '')
      if (av < bv) return -1 * dir
      if (av > bv) return 1 * dir
      return 0
    })

    return rows
  }, [candidates, search, statusFilter, departmentFilter, yearFilter, sort])

  const selectedCandidates = useMemo(
    () => candidates.filter((candidate) => selectedIds.has(candidate.id)),
    [candidates, selectedIds]
  )

  const toggleCandidate = (id) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleVisibleCandidates = () => {
    setSelectedIds((current) => {
      const next = new Set(current)
      const allVisibleSelected = visibleCandidates.length > 0 && visibleCandidates.every((candidate) => next.has(candidate.id))
      visibleCandidates.forEach((candidate) => {
        if (allVisibleSelected) next.delete(candidate.id)
        else next.add(candidate.id)
      })
      return next
    })
  }

  const handleExport = async () => {
    setExporting(true)
    setError(null)
    try {
      const records = await listCandidatesForExport()
      const { headers, rows } = buildCandidateExport(records)
      downloadExcel(
        `alpha-recruitment-candidates-${new Date().toISOString().slice(0, 10)}.xls`,
        headers,
        rows
      )
    } catch (err) {
      setError(err.message || 'Failed to export candidates.')
    } finally {
      setExporting(false)
    }
  }

  const handleWalkInCreated = async (candidateId) => {
    const data = await listCandidates()
    setCandidates(data)
    setSelectedIds(new Set())
    setSearch('')
    setStatusFilter('All')
    setDepartmentFilter('All')
    setYearFilter('All')
    setError(null)
    return candidateId
  }

  return (
    <main className="min-h-screen bg-neutral-950 px-4 py-8 text-neutral-100 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Admin dashboard</h1>
            <p className="text-sm text-neutral-400">Signed in as {session?.user?.email}</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setWalkInDialogOpen(true)}
              className="flex items-center gap-2 rounded-full bg-emerald-400 px-4 py-2 text-sm font-medium text-neutral-950 transition hover:bg-emerald-300"
            >
              <UserPlus className="h-4 w-4" />
              Add walk-in candidate
            </button>
            <Link
              to="/admin/interviews"
              className="flex items-center gap-2 rounded-full border border-neutral-700 px-4 py-2 text-sm font-medium text-neutral-100 transition hover:border-neutral-500"
            >
              <CalendarClock className="h-4 w-4" />
              Interviews
            </Link>
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="flex items-center gap-2 rounded-full border border-emerald-400/50 px-4 py-2 text-sm font-medium text-emerald-300 transition hover:border-emerald-300 hover:text-emerald-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {exporting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              {exporting ? 'Exporting...' : 'Export Excel'}
            </button>
            <button
              type="button"
              onClick={() => supabase.auth.signOut()}
              className="flex items-center gap-2 rounded-full border border-neutral-700 px-4 py-2 text-sm font-medium text-neutral-100 transition hover:border-neutral-500"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
          </div>
        ) : (
          <>
            <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {STAT_DEFS.map((s, i) => (
                <div
                  key={s.key}
                  style={{ animationDelay: `${i * 40}ms` }}
                  className="animate-fade-slide-up rounded-2xl border border-neutral-800 bg-neutral-900/40 p-4 backdrop-blur-sm transition hover:border-neutral-700"
                >
                  <p className="text-2xl font-semibold tracking-tight">{stats[s.key] ?? 0}</p>
                  <p className="mt-1 text-xs text-neutral-400">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                <input
                  className={`${inputClass} w-56 pl-9`}
                  placeholder="Search name or candidate ID"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                className={inputClass}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All statuses</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select
                className={inputClass}
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
              >
                <option value="All">All departments</option>
                {DEPARTMENTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <select
                className={inputClass}
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
              >
                <option value="All">All years</option>
                {YEAR_OPTIONS.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <span className="text-xs text-neutral-500">
                {visibleCandidates.length} of {candidates.length}
              </span>
              {selectedCandidates.length > 0 && (
                <button
                    type="button"
                    onClick={() => setBulkEmailOpen(true)}
                    className="rounded-full border border-emerald-400/50 px-4 py-2 text-sm font-medium text-emerald-300 transition hover:border-emerald-300 hover:text-emerald-200"
                  >
                    Send to selected ({selectedCandidates.length})
                  </button>
              )}
            </div>

            <div
              style={{ animationDelay: '150ms' }}
              className="animate-fade-slide-up overflow-x-auto rounded-2xl border border-neutral-800 bg-neutral-900/20 backdrop-blur-sm"
            >
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-neutral-800 bg-neutral-900/60">
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-neutral-400">
                      <input
                        type="checkbox"
                        aria-label="Select visible candidates"
                        checked={visibleCandidates.length > 0 && visibleCandidates.every((candidate) => selectedIds.has(candidate.id))}
                        onChange={toggleVisibleCandidates}
                      />
                    </th>
                    <SortHeader
                      label="Candidate ID"
                      field="candidate_id"
                      sort={sort}
                      onSort={handleSort}
                    />
                    <SortHeader label="Name" field="full_name" sort={sort} onSort={handleSort} />
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-neutral-400">
                      Course
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-neutral-400">
                      Phone
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-neutral-400">
                      Year
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-neutral-400">
                      Department preference
                    </th>
                    <SortHeader
                      label="Application date"
                      field="created_at"
                      sort={sort}
                      onSort={handleSort}
                    />
                    <SortHeader label="Status" field="status" sort={sort} onSort={handleSort} />
                    <SortHeader
                      label="Interview score"
                      field="interview_score"
                      sort={sort}
                      onSort={handleSort}
                    />
                    <SortHeader
                      label="Final score"
                      field="final_score"
                      sort={sort}
                      onSort={handleSort}
                    />
                    <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wide text-neutral-400">
                      Interview slot
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleCandidates.map((c) => (
                    <tr
                      key={c.id}
                      onClick={() => navigate(`/admin/candidates/${c.id}`)}
                      className="cursor-pointer border-b border-neutral-800/60 transition-colors last:border-0 hover:bg-neutral-900/60"
                    >
                      <td className="px-4 py-3" onClick={(event) => event.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select ${c.full_name}`}
                          checked={selectedIds.has(c.id)}
                          onChange={() => toggleCandidate(c.id)}
                        />
                      </td>
                      <td className="px-4 py-3 font-mono text-emerald-400">{c.candidate_id}</td>
                      <td className="px-4 py-3">{c.full_name}</td>
                      <td className="px-4 py-3 text-neutral-300">{c.course || '—'}</td>
                      <td className="px-4 py-3 text-neutral-300">{c.phone || '—'}</td>
                      <td className="px-4 py-3 text-neutral-300">{c.year}</td>
                      <td className="px-4 py-3 text-neutral-300">
                        {[c.department_pref_1, c.department_pref_2, c.department_pref_3]
                          .filter(Boolean)
                          .join(', ')}
                      </td>
                      <td className="px-4 py-3 text-neutral-300">
                        {new Date(c.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-4 py-3 text-neutral-300">
                        {c.interview_score != null
                          ? `${c.interview_score} / ${INTERVIEW_SCORE_MAX}`
                          : 'Pending'}
                      </td>
                      <td className="px-4 py-3 text-neutral-300">
                        {(() => {
                          const final = finalScoreOf(c)
                          return final != null ? `${Math.round(final)}%` : 'Pending'
                        })()}
                      </td>
                      <td className="px-4 py-3 text-neutral-400">
                        {formatSlot(c.slot) ?? 'Not scheduled'}
                      </td>
                    </tr>
                  ))}
                  {visibleCandidates.length === 0 && (
                    <tr>
                      <td colSpan={12} className="px-4 py-10 text-center text-neutral-500">
                        No candidates match these filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
      {bulkEmailOpen && (
        <BulkEmailDialog candidates={selectedCandidates} onClose={() => setBulkEmailOpen(false)} />
      )}
      {walkInDialogOpen && (
        <CreateWalkInCandidateDialog
          onClose={() => setWalkInDialogOpen(false)}
          onCreated={handleWalkInCreated}
        />
      )}
    </main>
  )
}

export default Dashboard
