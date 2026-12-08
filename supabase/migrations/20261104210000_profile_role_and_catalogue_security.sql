ALTER TABLE public.profiles ALTER COLUMN role SET DEFAULT 'learner';
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS school_name text,
  ADD COLUMN IF NOT EXISTS current_grade text,
  ADD COLUMN IF NOT EXISTS current_level text,
  ADD COLUMN IF NOT EXISTS intended_study_year text,
  ADD COLUMN IF NOT EXISTS preferred_provinces text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS preferred_institutions text,
  ADD COLUMN IF NOT EXISTS preferred_qualifications text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS preferred_study_modes text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS career_interests text,
  ADD COLUMN IF NOT EXISTS study_fields text,
  ADD COLUMN IF NOT EXISTS education_level text;

ALTER TABLE public.institutions
  DROP CONSTRAINT IF EXISTS institutions_institution_type_check;
ALTER TABLE public.institutions
  ADD CONSTRAINT institutions_institution_type_check
  CHECK (institution_type IN (
    'Public University',
    'Private University',
    'Public TVET College',
    'Private College',
    'Private Higher Education Institution',
    'Other recognised education provider',
    'Other'
  ));

CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_is_admin boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'system_admin')
  ) INTO caller_is_admin;

  IF TG_OP = 'INSERT' THEN
    IF NEW.role IS DISTINCT FROM 'learner' AND NOT caller_is_admin THEN
      RAISE EXCEPTION 'Only an administrator can assign profile roles'
        USING ERRCODE = '42501';
    END IF;
  ELSIF NEW.role IS DISTINCT FROM OLD.role AND NOT caller_is_admin THEN
    RAISE EXCEPTION 'Only an administrator can change profile roles'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_profile_role_escalation ON public.profiles;
CREATE TRIGGER protect_profile_role_escalation
  BEFORE INSERT OR UPDATE OF role ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_role_escalation();

DROP POLICY IF EXISTS "Prevent role escalation" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Admins can manage institutions" ON public.institutions;
CREATE POLICY "Admins can manage institutions"
  ON public.institutions FOR ALL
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

DROP POLICY IF EXISTS "Admins can manage campuses" ON public.campuses;
CREATE POLICY "Admins can manage campuses"
  ON public.campuses FOR ALL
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

DROP POLICY IF EXISTS "Admins can manage courses" ON public.courses;
CREATE POLICY "Admins can manage courses"
  ON public.courses FOR ALL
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

DROP POLICY IF EXISTS "Admins can manage course requirements" ON public.course_requirements;
CREATE POLICY "Admins can manage course requirements"
  ON public.course_requirements FOR ALL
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

DROP POLICY IF EXISTS "Admins can manage course links" ON public.course_links;
CREATE POLICY "Admins can manage course links"
  ON public.course_links FOR ALL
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

DROP POLICY IF EXISTS "Admins can manage course intakes" ON public.course_intakes;
CREATE POLICY "Admins can manage course intakes"
  ON public.course_intakes FOR ALL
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

DROP POLICY IF EXISTS "Admins can manage funding" ON public.funding_opportunities;
CREATE POLICY "Admins can manage funding"
  ON public.funding_opportunities FOR ALL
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

DROP POLICY IF EXISTS "Admins can update bulk imports" ON public.bulk_imports;
CREATE POLICY "Admins can update bulk imports"
  ON public.bulk_imports FOR UPDATE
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

DROP POLICY IF EXISTS "Staff can view own staff record" ON public.staff;
CREATE POLICY "Staff can view own staff record"
  ON public.staff FOR SELECT
  USING (
    user_id = auth.uid()
    AND is_active = true
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'staff'
    )
  );
