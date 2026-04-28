
-- Allow anonymous to read share tokens (the token itself is the secret)
CREATE POLICY "Public can read share tokens by token" ON public.report_share_tokens
  FOR SELECT TO anon, authenticated
  USING (true);

-- Allow anonymous to read cabinet name when a share token references it
CREATE POLICY "Public can read cabinets via share token" ON public.cabinets
  FOR SELECT TO anon
  USING (EXISTS (SELECT 1 FROM public.report_share_tokens t WHERE t.cabinet_id = cabinets.id));

-- Allow anonymous to read logs if their cabinet has any share token
-- (We restrict in the app layer to the month requested by the token.)
CREATE POLICY "Public can read logs via share token" ON public.logs
  FOR SELECT TO anon
  USING (EXISTS (SELECT 1 FROM public.report_share_tokens t WHERE t.cabinet_id = logs.cabinet_id));

-- Allow anonymous to read coursier names for cabinets that have share tokens
CREATE POLICY "Public can read coursiers via share token" ON public.coursiers
  FOR SELECT TO anon
  USING (EXISTS (SELECT 1 FROM public.report_share_tokens t WHERE t.cabinet_id = coursiers.cabinet_id));
