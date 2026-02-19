
-- Fix ALL RLS policies: change from RESTRICTIVE to PERMISSIVE
-- The issue is that all policies were created as RESTRICTIVE (not permissive)
-- PostgreSQL requires at least one PERMISSIVE policy; restrictive-only = deny all

-- ============ PATRIMONIOS ============
DROP POLICY IF EXISTS "Authenticated can view patrimonios" ON public.patrimonios;
DROP POLICY IF EXISTS "Admin/Gestor can insert patrimonios" ON public.patrimonios;
DROP POLICY IF EXISTS "Admin/Gestor can update patrimonios" ON public.patrimonios;

CREATE POLICY "Authenticated can view patrimonios" ON public.patrimonios
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin/Gestor can insert patrimonios" ON public.patrimonios
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role));

CREATE POLICY "Admin/Gestor can update patrimonios" ON public.patrimonios
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role));

-- ============ MOVIMENTACOES_PATRIMONIO ============
DROP POLICY IF EXISTS "Authenticated can view movimentacoes" ON public.movimentacoes_patrimonio;
DROP POLICY IF EXISTS "Admin/Gestor can insert movimentacoes" ON public.movimentacoes_patrimonio;

CREATE POLICY "Authenticated can view movimentacoes" ON public.movimentacoes_patrimonio
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin/Gestor can insert movimentacoes" ON public.movimentacoes_patrimonio
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role));

-- ============ FUNCIONARIOS ============
DROP POLICY IF EXISTS "Authenticated can view funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Admin/Gestor can insert funcionarios" ON public.funcionarios;
DROP POLICY IF EXISTS "Admin/Gestor can update funcionarios" ON public.funcionarios;

CREATE POLICY "Authenticated can view funcionarios" ON public.funcionarios
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin/Gestor can insert funcionarios" ON public.funcionarios
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role));

CREATE POLICY "Admin/Gestor can update funcionarios" ON public.funcionarios
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role));

-- ============ ANEXOS ============
DROP POLICY IF EXISTS "Authenticated can view anexos" ON public.anexos;
DROP POLICY IF EXISTS "Admin/Gestor can insert anexos" ON public.anexos;
DROP POLICY IF EXISTS "Admin/Gestor can delete anexos" ON public.anexos;

CREATE POLICY "Authenticated can view anexos" ON public.anexos
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin/Gestor can insert anexos" ON public.anexos
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role));

CREATE POLICY "Admin/Gestor can delete anexos" ON public.anexos
  FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role));

-- ============ ANEXOS_FUNCIONARIOS ============
DROP POLICY IF EXISTS "Authenticated can view anexos_funcionarios" ON public.anexos_funcionarios;
DROP POLICY IF EXISTS "Admin/Gestor can insert anexos_funcionarios" ON public.anexos_funcionarios;
DROP POLICY IF EXISTS "Admin/Gestor can delete anexos_funcionarios" ON public.anexos_funcionarios;

CREATE POLICY "Authenticated can view anexos_funcionarios" ON public.anexos_funcionarios
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin/Gestor can insert anexos_funcionarios" ON public.anexos_funcionarios
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role));

CREATE POLICY "Admin/Gestor can delete anexos_funcionarios" ON public.anexos_funcionarios
  FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role));

-- ============ COMPONENTES_UPGRADE ============
DROP POLICY IF EXISTS "Authenticated can view upgrades" ON public.componentes_upgrade;
DROP POLICY IF EXISTS "Admin/Gestor can insert upgrades" ON public.componentes_upgrade;
DROP POLICY IF EXISTS "Admin/Gestor can update upgrades" ON public.componentes_upgrade;

CREATE POLICY "Authenticated can view upgrades" ON public.componentes_upgrade
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin/Gestor can insert upgrades" ON public.componentes_upgrade
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role));

CREATE POLICY "Admin/Gestor can update upgrades" ON public.componentes_upgrade
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'gestor'::app_role));

-- ============ PROFILES ============
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can view all profiles" ON public.profiles
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (user_id = auth.uid());

-- ============ USER_ROLES ============
DROP POLICY IF EXISTS "Users can view own role" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can insert roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can update roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can delete roles" ON public.user_roles;

CREATE POLICY "Users can view own role" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Admins can view all roles" ON public.user_roles
  FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can insert roles" ON public.user_roles
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update roles" ON public.user_roles
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete roles" ON public.user_roles
  FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
