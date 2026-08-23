-- Preserve the existing authenticated update policy while allowing the admin
-- surface to correct only the candidate's course and year.
grant update (course, year) on table public.applications to authenticated;
