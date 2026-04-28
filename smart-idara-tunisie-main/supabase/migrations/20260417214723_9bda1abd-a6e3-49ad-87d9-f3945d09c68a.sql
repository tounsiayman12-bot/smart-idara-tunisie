
-- Plans enum
CREATE TYPE public.cabinet_plan AS ENUM ('starter', 'pro', 'enterprise');
CREATE TYPE public.log_status AS ENUM ('certifie', 'en_attente', 'litige');

-- Cabinets
CREATE TABLE public.cabinets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  plan public.cabinet_plan NOT NULL DEFAULT 'starter',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  cabinet_id UUID NOT NULL REFERENCES public.cabinets(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_profiles_cabinet ON public.profiles(cabinet_id);

-- Coursiers
CREATE TABLE public.coursiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cabinet_id UUID NOT NULL REFERENCES public.cabinets(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_coursiers_cabinet ON public.coursiers(cabinet_id);

-- Logs
CREATE TABLE public.logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cabinet_id UUID NOT NULL REFERENCES public.cabinets(id) ON DELETE CASCADE,
  coursier_id UUID REFERENCES public.coursiers(id) ON DELETE SET NULL,
  administration TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  gps_lat NUMERIC,
  gps_lng NUMERIC,
  status public.log_status NOT NULL DEFAULT 'en_attente',
  cev_hash TEXT,
  pdf_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_logs_cabinet ON public.logs(cabinet_id);
CREATE INDEX idx_logs_timestamp ON public.logs(timestamp DESC);
CREATE INDEX idx_logs_status ON public.logs(status);

-- Litiges
CREATE TABLE public.litiges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  log_id UUID NOT NULL REFERENCES public.logs(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  resolved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_litiges_log ON public.litiges(log_id);

-- Report share tokens
CREATE TABLE public.report_share_tokens (
  token UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cabinet_id UUID NOT NULL REFERENCES public.cabinets(id) ON DELETE CASCADE,
  month INT NOT NULL,
  year INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ
);

CREATE INDEX idx_share_tokens_cabinet ON public.report_share_tokens(cabinet_id);

-- Helper: get cabinet for current user
CREATE OR REPLACE FUNCTION public.get_user_cabinet_id(_user_id UUID)
RETURNS UUID
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT cabinet_id FROM public.profiles WHERE id = _user_id LIMIT 1;
$$;

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_cabinets_updated BEFORE UPDATE ON public.cabinets
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_coursiers_updated BEFORE UPDATE ON public.coursiers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto create cabinet + profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _cabinet_id UUID;
  _cabinet_name TEXT;
  _full_name TEXT;
BEGIN
  _cabinet_name := COALESCE(NEW.raw_user_meta_data->>'cabinet_name', 'Mon Cabinet');
  _full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1));

  INSERT INTO public.cabinets (name, email, plan)
  VALUES (_cabinet_name, NEW.email, 'starter')
  RETURNING id INTO _cabinet_id;

  INSERT INTO public.profiles (id, cabinet_id, full_name)
  VALUES (NEW.id, _cabinet_id, _full_name);

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Enable RLS
ALTER TABLE public.cabinets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coursiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.litiges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_share_tokens ENABLE ROW LEVEL SECURITY;

-- Cabinets policies
CREATE POLICY "Users view own cabinet" ON public.cabinets FOR SELECT
  USING (id = public.get_user_cabinet_id(auth.uid()));
CREATE POLICY "Users update own cabinet" ON public.cabinets FOR UPDATE
  USING (id = public.get_user_cabinet_id(auth.uid()));

-- Profiles policies
CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT
  USING (id = auth.uid());
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE
  USING (id = auth.uid());

-- Coursiers policies
CREATE POLICY "Cabinet members view coursiers" ON public.coursiers FOR SELECT
  USING (cabinet_id = public.get_user_cabinet_id(auth.uid()));
CREATE POLICY "Cabinet members insert coursiers" ON public.coursiers FOR INSERT
  WITH CHECK (cabinet_id = public.get_user_cabinet_id(auth.uid()));
CREATE POLICY "Cabinet members update coursiers" ON public.coursiers FOR UPDATE
  USING (cabinet_id = public.get_user_cabinet_id(auth.uid()));
CREATE POLICY "Cabinet members delete coursiers" ON public.coursiers FOR DELETE
  USING (cabinet_id = public.get_user_cabinet_id(auth.uid()));

-- Logs policies
CREATE POLICY "Cabinet members view logs" ON public.logs FOR SELECT
  USING (cabinet_id = public.get_user_cabinet_id(auth.uid()));
CREATE POLICY "Cabinet members insert logs" ON public.logs FOR INSERT
  WITH CHECK (cabinet_id = public.get_user_cabinet_id(auth.uid()));
CREATE POLICY "Cabinet members update logs" ON public.logs FOR UPDATE
  USING (cabinet_id = public.get_user_cabinet_id(auth.uid()));

-- Litiges policies
CREATE POLICY "Cabinet members view litiges" ON public.litiges FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.logs l WHERE l.id = log_id AND l.cabinet_id = public.get_user_cabinet_id(auth.uid())));
CREATE POLICY "Cabinet members insert litiges" ON public.litiges FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.logs l WHERE l.id = log_id AND l.cabinet_id = public.get_user_cabinet_id(auth.uid())));
CREATE POLICY "Cabinet members update litiges" ON public.litiges FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.logs l WHERE l.id = log_id AND l.cabinet_id = public.get_user_cabinet_id(auth.uid())));

-- Share tokens policies
CREATE POLICY "Cabinet members manage own share tokens" ON public.report_share_tokens FOR ALL
  USING (cabinet_id = public.get_user_cabinet_id(auth.uid()))
  WITH CHECK (cabinet_id = public.get_user_cabinet_id(auth.uid()));
