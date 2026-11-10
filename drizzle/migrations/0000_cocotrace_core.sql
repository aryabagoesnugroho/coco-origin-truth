-- Profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  village text NOT NULL DEFAULT '',
  phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own profile select" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Own profile update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, village)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    COALESCE(NEW.raw_user_meta_data->>'village', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Batches
CREATE TABLE public.batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  code text NOT NULL UNIQUE DEFAULT ('CT-' || upper(substr(md5(gen_random_uuid()::text), 1, 6))),
  harvest_date date NOT NULL DEFAULT current_date,
  farm_name text NOT NULL,
  location text,
  variety text NOT NULL DEFAULT 'Kelapa Dalam',
  quantity integer NOT NULL DEFAULT 0,
  weight_kg numeric(10,2),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX batches_user_idx ON public.batches(user_id, harvest_date DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.batches TO authenticated;
GRANT ALL ON public.batches TO service_role;
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own batches select" ON public.batches FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own batches insert" ON public.batches FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own batches update" ON public.batches FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own batches delete" ON public.batches FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE TRIGGER batches_updated_at BEFORE UPDATE ON public.batches
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Events (trace steps)
CREATE TABLE public.batch_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  stage text NOT NULL,
  event_date date NOT NULL DEFAULT current_date,
  location text,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX batch_events_batch_idx ON public.batch_events(batch_id, event_date, created_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.batch_events TO authenticated;
GRANT ALL ON public.batch_events TO service_role;
ALTER TABLE public.batch_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Own events select" ON public.batch_events FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Own events insert" ON public.batch_events FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.batches b WHERE b.id = batch_id AND b.user_id = auth.uid()));
CREATE POLICY "Own events update" ON public.batch_events FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Own events delete" ON public.batch_events FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.validate_event_stage()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.stage NOT IN ('panen','pengupasan','pengeringan','penyimpanan','pengiriman','terjual') THEN
    RAISE EXCEPTION 'Tahap tidak valid: %', NEW.stage;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER batch_events_validate BEFORE INSERT OR UPDATE ON public.batch_events
FOR EACH ROW EXECUTE FUNCTION public.validate_event_stage();

-- Auto first step "panen" when a batch is created
CREATE OR REPLACE FUNCTION public.add_harvest_event()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.batch_events (batch_id, user_id, stage, event_date, location, notes)
  VALUES (NEW.id, NEW.user_id, 'panen', NEW.harvest_date, COALESCE(NEW.location, NEW.farm_name), 'Dipanen di ' || NEW.farm_name);
  RETURN NEW;
END; $$;
CREATE TRIGGER batches_add_harvest AFTER INSERT ON public.batches
FOR EACH ROW EXECUTE FUNCTION public.add_harvest_event();

-- Public trace lookup by code (no direct table access for visitors)
CREATE OR REPLACE FUNCTION public.get_batch_trace(_code text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'code', b.code,
    'harvest_date', b.harvest_date,
    'farm_name', b.farm_name,
    'location', b.location,
    'variety', b.variety,
    'quantity', b.quantity,
    'weight_kg', b.weight_kg,
    'farmer_name', NULLIF(p.full_name, ''),
    'village', NULLIF(p.village, ''),
    'events', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'stage', e.stage, 'event_date', e.event_date, 'location', e.location, 'notes', e.notes
      ) ORDER BY e.event_date, e.created_at)
      FROM public.batch_events e WHERE e.batch_id = b.id
    ), '[]'::jsonb)
  )
  FROM public.batches b
  LEFT JOIN public.profiles p ON p.id = b.user_id
  WHERE b.code = upper(trim(_code))
  LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.get_batch_trace(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_batch_trace(text) TO anon, authenticated, service_role;