CREATE TABLE public.administrations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT,
  city TEXT,
  latitude NUMERIC,
  longitude NUMERIC,
  geofence_radius INTEGER NOT NULL DEFAULT 75,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.administrations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view administrations"
ON public.administrations FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Anon can view administrations via share token"
ON public.administrations FOR SELECT
TO anon
USING (EXISTS (SELECT 1 FROM public.report_share_tokens));

INSERT INTO public.administrations (name, address, city, latitude, longitude, geofence_radius) VALUES
  ('CNSS Sfax', 'Avenue Habib Bourguiba', 'Sfax', 34.7406, 10.7603, 75),
  ('Recette des Finances Sfax', 'Rue Patrice Lumumba', 'Sfax', 34.7392, 10.7589, 60),
  ('Municipalité de Sfax', 'Place Bab Bhar', 'Sfax', 34.7384, 10.7596, 80),
  ('CNSS Tunis', 'Avenue Mohamed V', 'Tunis', 36.8065, 10.1815, 75),
  ('Recette des Finances Tunis', 'Rue Jamel Abdennaceur', 'Tunis', 36.8008, 10.1850, 60),
  ('Municipalité de Tunis', 'Place de la Kasbah', 'Tunis', 36.7989, 10.1707, 80),
  ('CNSS Sousse', 'Avenue Léopold Sédar Senghor', 'Sousse', 35.8256, 10.6369, 75),
  ('Direction Régionale des Impôts Sfax', 'Avenue Ali Belhouane', 'Sfax', 34.7378, 10.7641, 70);