-- Provision the agency, profile, and initial agency-admin role from onboarding
-- metadata so signup is atomic from the product's point of view.

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  agency_name TEXT;
  agency_slug TEXT;
  new_agency_id UUID;
  admin_role_id UUID;
BEGIN
  agency_name := NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'agency_name', '')), '');
  agency_slug := lower(regexp_replace(COALESCE(agency_name, 'agency-' || left(NEW.id::text, 8)), '[^a-zA-Z0-9]+', '-', 'g'));
  agency_slug := trim(both '-' from agency_slug);

  IF agency_name IS NOT NULL THEN
    agency_slug := left(agency_slug, 48) || '-' || left(replace(NEW.id::text, '-', ''), 8);
    INSERT INTO public.agencies (name, slug, email, phone, address)
    VALUES (
      agency_name,
      agency_slug,
      COALESCE(NEW.email, ''),
      NULLIF(NEW.raw_user_meta_data ->> 'phone', ''),
      NULLIF(NEW.raw_user_meta_data ->> 'address', '')
    )
    RETURNING id INTO new_agency_id;
  END IF;

  INSERT INTO public.profiles (id, agency_id, email, full_name, phone)
  VALUES (
    NEW.id,
    new_agency_id,
    COALESCE(NEW.email, ''),
    NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'phone', '')
  )
  ON CONFLICT (id) DO UPDATE SET
    agency_id = COALESCE(EXCLUDED.agency_id, public.profiles.agency_id),
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    phone = COALESCE(EXCLUDED.phone, public.profiles.phone);

  IF new_agency_id IS NOT NULL THEN
    SELECT id INTO admin_role_id FROM public.roles WHERE name = 'agency_admin' LIMIT 1;
    IF admin_role_id IS NOT NULL THEN
      INSERT INTO public.user_roles (user_id, role_id, agency_id)
      VALUES (NEW.id, admin_role_id, new_agency_id)
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
