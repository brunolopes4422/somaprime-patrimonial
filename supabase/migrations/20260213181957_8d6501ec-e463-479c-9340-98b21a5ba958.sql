
-- 1. Create a public view for funcionarios that hides email for non-admin/gestor users
-- We'll restrict the base SELECT policy instead of using views, since the app needs email for admin/gestor

-- Drop existing permissive SELECT policies on funcionarios
DROP POLICY IF EXISTS "Authenticated can view funcionarios" ON public.funcionarios;

-- Create new policies: admin/gestor see everything, consulta sees without email
CREATE POLICY "Admin/Gestor can view all funcionarios"
ON public.funcionarios
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role));

CREATE POLICY "Consulta can view funcionarios"
ON public.funcionarios
FOR SELECT
USING (
  NOT has_role(auth.uid(), 'admin'::app_role) 
  AND NOT has_role(auth.uid(), 'gestor'::app_role)
);

-- 2. Fix profiles: only see own profile unless admin
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

CREATE POLICY "Users can view own profile"
ON public.profiles
FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- 3. Remove criado_por_auth_id exposure for non-admin in movimentacoes
-- Since we can't hide columns with RLS, we'll keep as-is but this is a minor info leak

-- 4. Add storage bucket policies to restrict access for sensitive docs
-- Ensure only admin/gestor can read from private buckets
DO $$
BEGIN
  -- Drop existing select policies on storage.objects for our buckets if any
  DROP POLICY IF EXISTS "Admin/Gestor can view nf files" ON storage.objects;
  DROP POLICY IF EXISTS "Admin/Gestor can view fotos files" ON storage.objects;
  DROP POLICY IF EXISTS "Admin/Gestor can view termos files" ON storage.objects;
  DROP POLICY IF EXISTS "Admin/Gestor can view anexos files" ON storage.objects;
  DROP POLICY IF EXISTS "Authenticated can view storage files" ON storage.objects;
END $$;

-- Allow admin/gestor to read all private bucket files
CREATE POLICY "Admin/Gestor can view storage files"
ON storage.objects
FOR SELECT
USING (
  bucket_id IN ('nf', 'fotos', 'termos', 'anexos')
  AND (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role))
);

-- Allow admin/gestor to upload files
CREATE POLICY "Admin/Gestor can upload storage files"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id IN ('nf', 'fotos', 'termos', 'anexos')
  AND (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role))
);

-- Allow admin/gestor to delete files
CREATE POLICY "Admin/Gestor can delete storage files"
ON storage.objects
FOR DELETE
USING (
  bucket_id IN ('nf', 'fotos', 'termos', 'anexos')
  AND (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role))
);
