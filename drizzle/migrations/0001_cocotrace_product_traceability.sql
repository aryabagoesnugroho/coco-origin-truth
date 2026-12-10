-- Additive schema: preserve existing profiles, batches and batch_events.
CREATE TYPE public.cocotrace_role AS ENUM ('producer', 'verifier', 'consumer', 'admin');
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.cocotrace_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY roles_read_own ON public.user_roles FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE FUNCTION public.has_role(_user_id uuid, _role public.cocotrace_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;
REVOKE ALL ON FUNCTION public.has_role(uuid, public.cocotrace_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.cocotrace_role) TO authenticated, service_role;

CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  producer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (length(trim(name)) > 0),
  region text NOT NULL DEFAULT '',
  product_type text NOT NULL DEFAULT 'Gula kelapa',
  raw_material text NOT NULL DEFAULT 'Nira kelapa',
  processing_method text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'verified', 'rejected', 'published', 'archived')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, producer_id),
  CHECK ((status = 'published') = (published_at IS NOT NULL))
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT SELECT ON public.products TO anon;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE INDEX products_producer_created_idx ON public.products(producer_id, created_at DESC);
CREATE INDEX products_published_idx ON public.products(created_at DESC) WHERE status = 'published';
CREATE TRIGGER products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.batches ADD COLUMN product_id uuid REFERENCES public.products(id) ON DELETE RESTRICT;
ALTER TABLE public.batches ADD COLUMN production_date date NOT NULL DEFAULT current_date;
ALTER TABLE public.batches ADD COLUMN color text NOT NULL DEFAULT '';
ALTER TABLE public.batches ADD COLUMN aroma text NOT NULL DEFAULT '';
ALTER TABLE public.batches ADD COLUMN texture text NOT NULL DEFAULT '';
ALTER TABLE public.batches ADD COLUMN status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'in_review', 'verified', 'rejected', 'published', 'archived'));
-- Preserve legacy batches, linking each to an owner-matched product.
INSERT INTO public.profiles(id) SELECT DISTINCT b.user_id FROM public.batches b ON CONFLICT (id) DO NOTHING;
INSERT INTO public.products(id, producer_id, name, region, processing_method)
SELECT b.id, b.user_id, 'Gula kelapa — ' || b.code, coalesce(b.location, ''), 'Data batch sebelumnya' FROM public.batches b;
UPDATE public.batches SET product_id = id, production_date = harvest_date WHERE product_id IS NULL;
ALTER TABLE public.batches ADD CONSTRAINT batches_product_owner_fk FOREIGN KEY (product_id, user_id) REFERENCES public.products(id, producer_id) ON DELETE RESTRICT;
CREATE INDEX batches_product_created_idx ON public.batches(product_id, created_at DESC);

CREATE TABLE public.verifier_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
  verifier_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  assigned_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (batch_id, verifier_id)
);
GRANT SELECT ON public.verifier_assignments TO authenticated;
GRANT ALL ON public.verifier_assignments TO service_role;
ALTER TABLE public.verifier_assignments ENABLE ROW LEVEL SECURITY;
CREATE INDEX assignments_verifier_batch_idx ON public.verifier_assignments(verifier_id, batch_id);
CREATE INDEX assignments_assigner_idx ON public.verifier_assignments(assigned_by);
CREATE TRIGGER assignments_updated_at BEFORE UPDATE ON public.verifier_assignments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY assignments_read_own ON public.verifier_assignments FOR SELECT TO authenticated
USING (verifier_id = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'verifier')));
-- Assignment writes and role grants are trusted-backend-only; users cannot self-assign.

CREATE FUNCTION public.owns_batch(_batch_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.batches b WHERE b.id = _batch_id AND b.user_id = (select auth.uid()))
    AND (select public.has_role((select auth.uid()), 'producer'));
$$;
CREATE FUNCTION public.assigned_batch(_batch_id uuid, _write boolean DEFAULT false)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT (select public.has_role((select auth.uid()), 'verifier')) AND EXISTS (
    SELECT 1 FROM public.verifier_assignments a WHERE a.batch_id = _batch_id AND a.verifier_id = (select auth.uid())
    AND (a.status = 'active' OR (NOT _write AND a.status = 'completed'))
  );
$$;
CREATE FUNCTION public.assigned_product(_product_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.batches b WHERE b.product_id = _product_id AND public.assigned_batch(b.id));
$$;
REVOKE ALL ON FUNCTION public.owns_batch(uuid), public.assigned_batch(uuid, boolean), public.assigned_product(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.owns_batch(uuid), public.assigned_batch(uuid, boolean), public.assigned_product(uuid) TO authenticated, service_role;

CREATE POLICY products_public_read ON public.products FOR SELECT TO anon USING (status = 'published');
CREATE POLICY products_read ON public.products FOR SELECT TO authenticated USING (
  status = 'published' OR (producer_id = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'producer'))) OR public.assigned_product(id)
);
CREATE POLICY products_insert ON public.products FOR INSERT TO authenticated WITH CHECK (
  producer_id = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'producer')) AND status IN ('draft', 'submitted')
);
CREATE POLICY products_update ON public.products FOR UPDATE TO authenticated
USING (producer_id = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'producer')))
WITH CHECK (producer_id = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'producer')));
CREATE POLICY products_delete ON public.products FOR DELETE TO authenticated
USING (producer_id = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'producer')) AND status = 'draft');

DROP POLICY "Own batches select" ON public.batches;
DROP POLICY "Own batches insert" ON public.batches;
DROP POLICY "Own batches update" ON public.batches;
DROP POLICY "Own batches delete" ON public.batches;
CREATE POLICY batches_read ON public.batches FOR SELECT TO authenticated USING (public.owns_batch(id) OR public.assigned_batch(id));
CREATE POLICY batches_insert ON public.batches FOR INSERT TO authenticated WITH CHECK (
  user_id = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'producer')) AND product_id IS NOT NULL AND status IN ('draft', 'submitted')
);
CREATE POLICY batches_update ON public.batches FOR UPDATE TO authenticated USING (public.owns_batch(id))
WITH CHECK (user_id = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'producer')) AND product_id IS NOT NULL);
CREATE POLICY batches_delete ON public.batches FOR DELETE TO authenticated USING (public.owns_batch(id) AND status = 'draft');

CREATE TABLE public.inspections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE RESTRICT,
  inspector_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  inspection_date timestamptz NOT NULL DEFAULT now(),
  findings jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'passed', 'failed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.inspections TO authenticated;
GRANT ALL ON public.inspections TO service_role;
ALTER TABLE public.inspections ENABLE ROW LEVEL SECURITY;
CREATE INDEX inspections_batch_created_idx ON public.inspections(batch_id, created_at DESC);
CREATE INDEX inspections_inspector_idx ON public.inspections(inspector_id);
CREATE TRIGGER inspections_updated_at BEFORE UPDATE ON public.inspections FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY inspections_read ON public.inspections FOR SELECT TO authenticated USING (public.owns_batch(batch_id) OR public.assigned_batch(batch_id));
CREATE POLICY inspections_insert ON public.inspections FOR INSERT TO authenticated WITH CHECK (inspector_id = (select auth.uid()) AND public.assigned_batch(batch_id, true));
CREATE POLICY inspections_update ON public.inspections FOR UPDATE TO authenticated USING (inspector_id = (select auth.uid()) AND public.assigned_batch(batch_id, true)) WITH CHECK (inspector_id = (select auth.uid()) AND public.assigned_batch(batch_id, true));

CREATE TABLE public.ai_analyses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL UNIQUE REFERENCES public.batches(id) ON DELETE RESTRICT,
  model_name text NOT NULL,
  score numeric(5,2) CHECK (score BETWEEN 0 AND 100),
  result jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  analyzed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.ai_analyses TO authenticated;
GRANT ALL ON public.ai_analyses TO service_role;
ALTER TABLE public.ai_analyses ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER ai_analyses_updated_at BEFORE UPDATE ON public.ai_analyses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY ai_analyses_read ON public.ai_analyses FOR SELECT TO authenticated USING (public.owns_batch(batch_id) OR public.assigned_batch(batch_id));

CREATE TABLE public.verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE RESTRICT,
  verifier_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  decision text NOT NULL CHECK (decision IN ('pending', 'approved', 'rejected')),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.verifications TO authenticated;
GRANT ALL ON public.verifications TO service_role;
ALTER TABLE public.verifications ENABLE ROW LEVEL SECURITY;
CREATE INDEX verifications_batch_created_idx ON public.verifications(batch_id, created_at DESC);
CREATE INDEX verifications_verifier_idx ON public.verifications(verifier_id);
CREATE TRIGGER verifications_updated_at BEFORE UPDATE ON public.verifications FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY verifications_read ON public.verifications FOR SELECT TO authenticated USING (public.owns_batch(batch_id) OR public.assigned_batch(batch_id));
CREATE POLICY verifications_insert ON public.verifications FOR INSERT TO authenticated WITH CHECK (verifier_id = (select auth.uid()) AND public.assigned_batch(batch_id, true));

CREATE TABLE public.blockchain_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE RESTRICT,
  sequence_number bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  record_type text NOT NULL CHECK (record_type IN ('registration', 'inspection', 'ai_analysis', 'verification', 'distribution')),
  payload jsonb NOT NULL,
  previous_hash text,
  record_hash text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'recorded' CHECK (status IN ('recorded', 'invalid')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.blockchain_records TO authenticated;
GRANT ALL ON public.blockchain_records TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.blockchain_records_sequence_number_seq TO service_role;
ALTER TABLE public.blockchain_records ENABLE ROW LEVEL SECURITY;
CREATE INDEX blockchain_batch_created_idx ON public.blockchain_records(batch_id, created_at DESC);
CREATE POLICY blockchain_read ON public.blockchain_records FOR SELECT TO authenticated USING (public.owns_batch(batch_id) OR public.assigned_batch(batch_id));

CREATE TABLE public.distributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE RESTRICT,
  destination text NOT NULL CHECK (length(trim(destination)) > 0),
  quantity_kg numeric(12,2) NOT NULL CHECK (quantity_kg > 0),
  shipped_at timestamptz,
  delivered_at timestamptz,
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'shipped', 'delivered', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (delivered_at IS NULL OR (shipped_at IS NOT NULL AND delivered_at >= shipped_at))
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.distributions TO authenticated;
GRANT ALL ON public.distributions TO service_role;
ALTER TABLE public.distributions ENABLE ROW LEVEL SECURITY;
CREATE INDEX distributions_batch_created_idx ON public.distributions(batch_id, created_at DESC);
CREATE TRIGGER distributions_updated_at BEFORE UPDATE ON public.distributions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE POLICY distributions_read ON public.distributions FOR SELECT TO authenticated USING (public.owns_batch(batch_id) OR public.assigned_batch(batch_id));
CREATE POLICY distributions_insert ON public.distributions FOR INSERT TO authenticated WITH CHECK (public.owns_batch(batch_id));
CREATE POLICY distributions_update ON public.distributions FOR UPDATE TO authenticated USING (public.owns_batch(batch_id)) WITH CHECK (public.owns_batch(batch_id));
CREATE POLICY distributions_delete ON public.distributions FOR DELETE TO authenticated USING (public.owns_batch(batch_id) AND status = 'planned');

-- Only trusted backend work may set official verification/publication states.
CREATE FUNCTION public.guard_official_status() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'UPDATE' AND (NEW.id IS DISTINCT FROM OLD.id OR
      (TG_TABLE_NAME = 'products' AND to_jsonb(NEW)->>'producer_id' IS DISTINCT FROM to_jsonb(OLD)->>'producer_id') OR
      (TG_TABLE_NAME = 'batches' AND (to_jsonb(NEW)->>'user_id' IS DISTINCT FROM to_jsonb(OLD)->>'user_id' OR to_jsonb(NEW)->>'product_id' IS DISTINCT FROM to_jsonb(OLD)->>'product_id'))) THEN
      RAISE EXCEPTION 'Kepemilikan dan relasi tidak boleh diubah' USING ERRCODE = '42501';
    END IF;
    IF TG_OP = 'INSERT' AND NEW.status NOT IN ('draft', 'submitted') THEN
      RAISE EXCEPTION 'Status resmi hanya ditetapkan backend' USING ERRCODE = '42501';
    END IF;
    IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status AND NEW.status NOT IN ('draft', 'submitted', 'archived') THEN
      RAISE EXCEPTION 'Status resmi hanya ditetapkan backend' USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER products_guard BEFORE INSERT OR UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.guard_official_status();
CREATE TRIGGER batches_guard BEFORE INSERT OR UPDATE ON public.batches FOR EACH ROW EXECUTE FUNCTION public.guard_official_status();

-- Replace the legacy public RPC that exposed unpublished batches and profile data.
CREATE OR REPLACE FUNCTION public.get_batch_trace(_code text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('code', b.code, 'product_name', p.name, 'region', p.region,
    'production_date', b.production_date, 'status', b.status,
    'ai_score', (SELECT a.score FROM public.ai_analyses a WHERE a.batch_id = b.id AND a.status = 'completed'),
    'verification', (SELECT v.decision FROM public.verifications v WHERE v.batch_id = b.id ORDER BY v.created_at DESC LIMIT 1))
  FROM public.batches b JOIN public.products p ON p.id = b.product_id
  WHERE b.code = upper(trim(_code)) AND p.status = 'published' AND b.status = 'published' LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_batch_trace(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_batch_trace(text) TO anon, authenticated, service_role;

COMMENT ON TABLE public.profiles IS 'User-facing profile only. Passwords are managed exclusively by backend Auth.';
COMMENT ON TABLE public.verifier_assignments IS 'Assignments provisioned by trusted backend only; verifier access is limited to assigned batches.';
COMMENT ON TABLE public.blockchain_records IS 'Server-written blockchain simulation records; not a distributed blockchain network.';
