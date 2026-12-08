-- Security fix: course_categories was created without Row Level Security.
-- In Supabase, a public table without RLS can be read AND modified by anyone
-- holding the publishable/anon key. This keeps categories publicly readable
-- and restricts writes to catalogue administrators (same pattern as institutions).
-- Non-destructive: no data is changed.

ALTER TABLE public.course_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read course categories" ON public.course_categories;
CREATE POLICY "Anyone can read course categories"
  ON public.course_categories FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can manage course categories" ON public.course_categories;
CREATE POLICY "Admins can manage course categories"
  ON public.course_categories FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('admin', 'system_admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('admin', 'system_admin')
    )
  );
