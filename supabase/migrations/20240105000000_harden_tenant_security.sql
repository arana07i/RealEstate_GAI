-- Tenant isolation helpers and policy hardening.
-- This migration intentionally uses auth.uid()/profiles instead of a client-
-- controlled request setting or HTTP header.

CREATE OR REPLACE FUNCTION public.user_agency_id()
RETURNS UUID
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT agency_id FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.user_has_agency_access(target_agency_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND agency_id = target_agency_id
  ) OR EXISTS (
    SELECT 1
    FROM public.user_roles ur
    JOIN public.roles r ON r.id = ur.role_id
    WHERE ur.user_id = auth.uid() AND r.name = 'super_admin'
  );
$$;

-- Agencies are provisioned by the trusted onboarding trigger. A regular user
-- may only read/update the agency to which their profile is linked.
DROP POLICY IF EXISTS "Anyone insert agencies" ON public.agencies;
DROP POLICY IF EXISTS "Agency read agencies" ON public.agencies;
DROP POLICY IF EXISTS "Agency update agencies" ON public.agencies;
CREATE POLICY "Users read own agency"
  ON public.agencies FOR SELECT TO authenticated
  USING (public.user_has_agency_access(id));
CREATE POLICY "Users update own agency"
  ON public.agencies FOR UPDATE TO authenticated
  USING (public.user_has_agency_access(id))
  WITH CHECK (public.user_has_agency_access(id));

-- Replace client-controlled request.agency_id policies on the core tenant data.
DROP POLICY IF EXISTS "Agency read listings" ON public.listings;
DROP POLICY IF EXISTS "Agency insert listings" ON public.listings;
DROP POLICY IF EXISTS "Agency update listings" ON public.listings;
DROP POLICY IF EXISTS "Agency delete listings" ON public.listings;
CREATE POLICY "Members read listings"
  ON public.listings FOR SELECT TO authenticated
  USING (public.user_has_agency_access(agency_id));
CREATE POLICY "Members insert listings"
  ON public.listings FOR INSERT TO authenticated
  WITH CHECK (public.user_has_agency_access(agency_id));
CREATE POLICY "Members update listings"
  ON public.listings FOR UPDATE TO authenticated
  USING (public.user_has_agency_access(agency_id))
  WITH CHECK (public.user_has_agency_access(agency_id));
CREATE POLICY "Members delete listings"
  ON public.listings FOR DELETE TO authenticated
  USING (public.user_has_agency_access(agency_id));

DROP POLICY IF EXISTS "Anyone insert inquiries" ON public.inquiries;
DROP POLICY IF EXISTS "Agency read inquiries" ON public.inquiries;
DROP POLICY IF EXISTS "Agency update inquiries" ON public.inquiries;
CREATE POLICY "Members read inquiries"
  ON public.inquiries FOR SELECT TO authenticated
  USING (public.user_has_agency_access(agency_id));
CREATE POLICY "Members update inquiries"
  ON public.inquiries FOR UPDATE TO authenticated
  USING (public.user_has_agency_access(agency_id))
  WITH CHECK (public.user_has_agency_access(agency_id));

DROP POLICY IF EXISTS "Agency read visits" ON public.visits;
DROP POLICY IF EXISTS "Agency insert visits" ON public.visits;
DROP POLICY IF EXISTS "Agency update visits" ON public.visits;
DROP POLICY IF EXISTS "Agency delete visits" ON public.visits;
CREATE POLICY "Members read visits"
  ON public.visits FOR SELECT TO authenticated
  USING (public.user_has_agency_access(agency_id));
CREATE POLICY "Members insert visits"
  ON public.visits FOR INSERT TO authenticated
  WITH CHECK (public.user_has_agency_access(agency_id));
CREATE POLICY "Members update visits"
  ON public.visits FOR UPDATE TO authenticated
  USING (public.user_has_agency_access(agency_id))
  WITH CHECK (public.user_has_agency_access(agency_id));
CREATE POLICY "Members delete visits"
  ON public.visits FOR DELETE TO authenticated
  USING (public.user_has_agency_access(agency_id));

DROP POLICY IF EXISTS "Agency read leads" ON public.leads;
DROP POLICY IF EXISTS "Agency insert leads" ON public.leads;
DROP POLICY IF EXISTS "Agency update leads" ON public.leads;
DROP POLICY IF EXISTS "Agency delete leads" ON public.leads;
CREATE POLICY "Members read leads"
  ON public.leads FOR SELECT TO authenticated
  USING (public.user_has_agency_access(agency_id));
CREATE POLICY "Members insert leads"
  ON public.leads FOR INSERT TO authenticated
  WITH CHECK (public.user_has_agency_access(agency_id));
CREATE POLICY "Members update leads"
  ON public.leads FOR UPDATE TO authenticated
  USING (public.user_has_agency_access(agency_id))
  WITH CHECK (public.user_has_agency_access(agency_id));
CREATE POLICY "Members delete leads"
  ON public.leads FOR DELETE TO authenticated
  USING (public.user_has_agency_access(agency_id));

-- Do not let an authenticated user upload into another tenant's path. New
-- uploads must use <agency-uuid>/properties/<filename>.
DROP POLICY IF EXISTS "Admins upload property images" ON storage.objects;
DROP POLICY IF EXISTS "Admins update property images" ON storage.objects;
DROP POLICY IF EXISTS "Admins delete property images" ON storage.objects;
CREATE POLICY "Members upload own property images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'property-images'
    AND public.user_has_agency_access(split_part(name, '/', 1)::UUID)
  );
CREATE POLICY "Members update own property images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id = 'property-images'
    AND public.user_has_agency_access(split_part(name, '/', 1)::UUID)
  );
CREATE POLICY "Members delete own property images"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'property-images'
    AND public.user_has_agency_access(split_part(name, '/', 1)::UUID)
  );
