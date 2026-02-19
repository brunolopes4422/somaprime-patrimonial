
-- Create table for funcionario attachments
CREATE TABLE public.anexos_funcionarios (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  funcionario_id uuid NOT NULL REFERENCES public.funcionarios(id) ON DELETE CASCADE,
  tipo tipo_anexo NOT NULL DEFAULT 'outro',
  arquivo_url text NOT NULL,
  nome_arquivo text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.anexos_funcionarios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can view anexos_funcionarios"
  ON public.anexos_funcionarios FOR SELECT
  USING (true);

CREATE POLICY "Admin/Gestor can insert anexos_funcionarios"
  ON public.anexos_funcionarios FOR INSERT
  WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'gestor'));

CREATE POLICY "Admin/Gestor can delete anexos_funcionarios"
  ON public.anexos_funcionarios FOR DELETE
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'gestor'));

-- Also add delete policy for patrimonio anexos
CREATE POLICY "Admin/Gestor can delete anexos"
  ON public.anexos FOR DELETE
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'gestor'));

-- Storage policies for uploading to existing buckets
-- Allow authenticated users to upload to anexos bucket
CREATE POLICY "Authenticated can upload anexos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'anexos' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated can view anexos files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'anexos' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated can upload fotos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'fotos' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated can view fotos files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'fotos' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated can upload nf"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'nf' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated can view nf files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'nf' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated can upload termos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'termos' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated can view termos files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'termos' AND auth.role() = 'authenticated');
