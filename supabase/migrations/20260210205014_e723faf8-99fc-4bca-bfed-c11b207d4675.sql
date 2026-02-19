
-- Enum types
CREATE TYPE public.app_role AS ENUM ('admin', 'gestor', 'consulta');
CREATE TYPE public.tipo_patrimonio AS ENUM ('pc', 'notebook', 'monitor', 'impressora', 'periferico', 'servidor', 'rede', 'outro');
CREATE TYPE public.status_patrimonio AS ENUM ('estoque', 'em_uso', 'manutencao', 'baixado');
CREATE TYPE public.tipo_movimentacao AS ENUM ('cadastro', 'entrega', 'transferencia', 'devolucao', 'upgrade', 'manutencao', 'baixa', 'edicao_config');
CREATE TYPE public.tipo_componente AS ENUM ('ram', 'ssd', 'hd', 'gpu', 'fonte', 'placa_mae', 'outro');
CREATE TYPE public.tipo_anexo AS ENUM ('nota_fiscal', 'foto', 'termo', 'outro');

-- User roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'consulta',
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function for role checking
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Helper to get user role
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_roles
  WHERE user_id = _user_id
  LIMIT 1
$$;

-- Funcionarios
CREATE TABLE public.funcionarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  email TEXT,
  setor TEXT,
  cargo TEXT,
  ativo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.funcionarios ENABLE ROW LEVEL SECURITY;

-- Patrimonios
CREATE TABLE public.patrimonios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo_patrimonial TEXT UNIQUE NOT NULL,
  tipo tipo_patrimonio NOT NULL DEFAULT 'outro',
  descricao TEXT,
  marca TEXT,
  modelo TEXT,
  numero_serie TEXT,
  cpu TEXT,
  ram TEXT,
  armazenamento TEXT,
  sistema_operacional TEXT,
  data_compra DATE,
  valor_compra NUMERIC(12,2),
  fornecedor TEXT,
  status status_patrimonio NOT NULL DEFAULT 'estoque',
  local_atual TEXT,
  usuario_atual_id UUID REFERENCES public.funcionarios(id),
  observacoes TEXT,
  qr_code_valor TEXT,
  qr_code_url TEXT,
  nf_url TEXT,
  foto_url TEXT,
  termo_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.patrimonios ENABLE ROW LEVEL SECURITY;

-- Movimentacoes (immutable history)
CREATE TABLE public.movimentacoes_patrimonio (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patrimonio_id UUID REFERENCES public.patrimonios(id) NOT NULL,
  tipo_movimentacao tipo_movimentacao NOT NULL,
  usuario_origem_id UUID REFERENCES public.funcionarios(id),
  usuario_destino_id UUID REFERENCES public.funcionarios(id),
  descricao_evento TEXT,
  config_antes JSONB,
  config_depois JSONB,
  criado_por_auth_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.movimentacoes_patrimonio ENABLE ROW LEVEL SECURITY;

-- Componentes upgrade
CREATE TABLE public.componentes_upgrade (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patrimonio_id UUID REFERENCES public.patrimonios(id) NOT NULL,
  tipo_componente tipo_componente NOT NULL,
  descricao TEXT,
  capacidade TEXT,
  data_instalacao DATE,
  valor NUMERIC(12,2),
  observacao TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.componentes_upgrade ENABLE ROW LEVEL SECURITY;

-- Anexos
CREATE TABLE public.anexos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patrimonio_id UUID REFERENCES public.patrimonios(id) NOT NULL,
  tipo tipo_anexo NOT NULL DEFAULT 'outro',
  arquivo_url TEXT NOT NULL,
  nome_arquivo TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.anexos ENABLE ROW LEVEL SECURITY;

-- Profiles (for display name in UI)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  nome TEXT,
  email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, nome, email)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'nome', NEW.email), NEW.email);
  -- Default role: consulta
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'consulta');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated_at trigger for patrimonios
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_patrimonios_updated_at
  BEFORE UPDATE ON public.patrimonios
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- PREVENT delete/update on movimentacoes (immutable)
CREATE OR REPLACE FUNCTION public.prevent_modify_movimentacoes()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Movimentações são imutáveis. Não é permitido alterar ou excluir registros.';
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER prevent_update_movimentacoes
  BEFORE UPDATE ON public.movimentacoes_patrimonio
  FOR EACH ROW EXECUTE FUNCTION public.prevent_modify_movimentacoes();

CREATE TRIGGER prevent_delete_movimentacoes
  BEFORE DELETE ON public.movimentacoes_patrimonio
  FOR EACH ROW EXECUTE FUNCTION public.prevent_modify_movimentacoes();

-- RLS POLICIES

-- user_roles: users can read their own role, admins can manage
CREATE POLICY "Users can view own role" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Admins can view all roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert roles" ON public.user_roles
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update roles" ON public.user_roles
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete roles" ON public.user_roles
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- profiles
CREATE POLICY "Users can view all profiles" ON public.profiles
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (user_id = auth.uid());

-- funcionarios: all authenticated can read, admin/gestor can write
CREATE POLICY "Authenticated can view funcionarios" ON public.funcionarios
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin/Gestor can insert funcionarios" ON public.funcionarios
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gestor'));

CREATE POLICY "Admin/Gestor can update funcionarios" ON public.funcionarios
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gestor'));

-- patrimonios: all authenticated read, admin/gestor write
CREATE POLICY "Authenticated can view patrimonios" ON public.patrimonios
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin/Gestor can insert patrimonios" ON public.patrimonios
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gestor'));

CREATE POLICY "Admin/Gestor can update patrimonios" ON public.patrimonios
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gestor'));

-- movimentacoes: all read, admin/gestor insert only
CREATE POLICY "Authenticated can view movimentacoes" ON public.movimentacoes_patrimonio
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin/Gestor can insert movimentacoes" ON public.movimentacoes_patrimonio
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gestor'));

-- componentes_upgrade
CREATE POLICY "Authenticated can view upgrades" ON public.componentes_upgrade
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin/Gestor can insert upgrades" ON public.componentes_upgrade
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gestor'));

CREATE POLICY "Admin/Gestor can update upgrades" ON public.componentes_upgrade
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gestor'));

-- anexos
CREATE POLICY "Authenticated can view anexos" ON public.anexos
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admin/Gestor can insert anexos" ON public.anexos
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'gestor'));

-- Storage buckets (private)
INSERT INTO storage.buckets (id, name, public) VALUES ('nf', 'nf', false);
INSERT INTO storage.buckets (id, name, public) VALUES ('fotos', 'fotos', false);
INSERT INTO storage.buckets (id, name, public) VALUES ('termos', 'termos', false);
INSERT INTO storage.buckets (id, name, public) VALUES ('anexos', 'anexos', false);

-- Storage policies - authenticated only
CREATE POLICY "Authenticated users can upload nf" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'nf');
CREATE POLICY "Authenticated users can view nf" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'nf');

CREATE POLICY "Authenticated users can upload fotos" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'fotos');
CREATE POLICY "Authenticated users can view fotos" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'fotos');

CREATE POLICY "Authenticated users can upload termos" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'termos');
CREATE POLICY "Authenticated users can view termos" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'termos');

CREATE POLICY "Authenticated users can upload anexos" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'anexos');
CREATE POLICY "Authenticated users can view anexos" ON storage.objects
  FOR SELECT TO authenticated USING (bucket_id = 'anexos');
