import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { ArrowLeft, Save } from "lucide-react";

const tipoOptions = [
  { value: "pc", label: "PC" }, { value: "notebook", label: "Notebook" },
  { value: "monitor", label: "Monitor" }, { value: "impressora", label: "Impressora" },
  { value: "periferico", label: "Periférico" }, { value: "servidor", label: "Servidor" },
  { value: "rede", label: "Rede" }, { value: "outro", label: "Outro" },
];

export default function PatrimonioEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, canWrite } = useAuth();
  const [funcionarios, setFuncionarios] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [original, setOriginal] = useState<any>(null);
  const [form, setForm] = useState({
    codigo_patrimonial: "", tipo: "pc", descricao: "", marca: "", modelo: "",
    numero_serie: "", cpu: "", ram: "", armazenamento: "", sistema_operacional: "",
    data_compra: "", valor_compra: "", fornecedor: "", status: "estoque",
    local_atual: "", usuario_atual_id: "", observacoes: "",
  });

  useEffect(() => {
    const loadData = async () => {
      const [{ data: p }, { data: funcs }] = await Promise.all([
        supabase.from("patrimonios").select("*").eq("id", id).maybeSingle(),
        supabase.from("funcionarios").select("id, nome").eq("ativo", true),
      ]);
      setFuncionarios(funcs || []);
      if (p) {
        setOriginal(p);
        setForm({
          codigo_patrimonial: p.codigo_patrimonial || "",
          tipo: p.tipo || "pc", descricao: p.descricao || "",
          marca: p.marca || "", modelo: p.modelo || "",
          numero_serie: p.numero_serie || "", cpu: p.cpu || "",
          ram: p.ram || "", armazenamento: p.armazenamento || "",
          sistema_operacional: p.sistema_operacional || "",
          data_compra: p.data_compra || "", valor_compra: p.valor_compra?.toString() || "",
          fornecedor: p.fornecedor || "", status: p.status || "estoque",
          local_atual: p.local_atual || "", usuario_atual_id: p.usuario_atual_id || "",
          observacoes: p.observacoes || "",
        });
      }
      setLoading(false);
    };
    loadData();
  }, [id]);

  const handleChange = (field: string, value: string) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canWrite) { toast.error("Sem permissão"); return; }
    setSaving(true);

    const configFields = ["tipo", "marca", "modelo", "cpu", "ram", "armazenamento", "sistema_operacional"];
    const configBefore: any = {};
    const configAfter: any = {};
    configFields.forEach((f) => {
      configBefore[f] = original?.[f] || "";
      configAfter[f] = (form as any)[f] || "";
    });

    const payload: any = {
      ...form,
      valor_compra: form.valor_compra ? parseFloat(form.valor_compra) : null,
      data_compra: form.data_compra || null,
      usuario_atual_id: form.usuario_atual_id || null,
    };

    const { error } = await supabase.from("patrimonios").update(payload).eq("id", id);
    if (error) {
      toast.error(error.message);
      setSaving(false);
      return;
    }

    // Log edit movement
    await supabase.from("movimentacoes_patrimonio").insert({
      patrimonio_id: id,
      tipo_movimentacao: "edicao_config",
      descricao_evento: "Edição dos dados do patrimônio",
      config_antes: configBefore,
      config_depois: configAfter,
      criado_por_auth_id: user?.id,
    });

    toast.success("Patrimônio atualizado com sucesso!");
    navigate(`/patrimonios/${id}`);
  };

  if (loading) return <div className="flex items-center justify-center py-20 text-muted-foreground">Carregando...</div>;

  return (
    <div className="animate-fade-in max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate(`/patrimonios/${id}`)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="page-title">Editar Patrimônio</h1>
          <p className="page-subtitle">{form.codigo_patrimonial}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Identificação</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Código Patrimonial *</Label>
              <Input value={form.codigo_patrimonial} onChange={(e) => handleChange("codigo_patrimonial", e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Tipo *</Label>
              <Select value={form.tipo} onValueChange={(v) => handleChange("tipo", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{tipoOptions.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Nº Série</Label><Input value={form.numero_serie} onChange={(e) => handleChange("numero_serie", e.target.value)} /></div>
            <div className="md:col-span-3 space-y-2"><Label>Descrição</Label><Input value={form.descricao} onChange={(e) => handleChange("descricao", e.target.value)} /></div>
            <div className="space-y-2"><Label>Marca</Label><Input value={form.marca} onChange={(e) => handleChange("marca", e.target.value)} /></div>
            <div className="space-y-2"><Label>Modelo</Label><Input value={form.modelo} onChange={(e) => handleChange("modelo", e.target.value)} /></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Configuração Técnica</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2"><Label>CPU</Label><Input value={form.cpu} onChange={(e) => handleChange("cpu", e.target.value)} /></div>
            <div className="space-y-2"><Label>RAM</Label><Input value={form.ram} onChange={(e) => handleChange("ram", e.target.value)} /></div>
            <div className="space-y-2"><Label>Armazenamento</Label><Input value={form.armazenamento} onChange={(e) => handleChange("armazenamento", e.target.value)} /></div>
            <div className="space-y-2"><Label>Sistema Operacional</Label><Input value={form.sistema_operacional} onChange={(e) => handleChange("sistema_operacional", e.target.value)} /></div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Aquisição e Local</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2"><Label>Data Compra</Label><Input type="date" value={form.data_compra} onChange={(e) => handleChange("data_compra", e.target.value)} /></div>
            <div className="space-y-2"><Label>Valor (R$)</Label><Input type="number" step="0.01" value={form.valor_compra} onChange={(e) => handleChange("valor_compra", e.target.value)} /></div>
            <div className="space-y-2"><Label>Fornecedor</Label><Input value={form.fornecedor} onChange={(e) => handleChange("fornecedor", e.target.value)} /></div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => handleChange("status", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="estoque">Estoque</SelectItem>
                  <SelectItem value="em_uso">Em Uso</SelectItem>
                  <SelectItem value="manutencao">Manutenção</SelectItem>
                  <SelectItem value="baixado">Baixado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Local Atual</Label><Input value={form.local_atual} onChange={(e) => handleChange("local_atual", e.target.value)} /></div>
            <div className="space-y-2">
              <Label>Responsável</Label>
              <Select value={form.usuario_atual_id} onValueChange={(v) => handleChange("usuario_atual_id", v)}>
                <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                <SelectContent>
                  {funcionarios.map((f) => <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Observações</CardTitle></CardHeader>
          <CardContent><Textarea value={form.observacoes} onChange={(e) => handleChange("observacoes", e.target.value)} rows={3} /></CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate(`/patrimonios/${id}`)}>Cancelar</Button>
          <Button type="submit" disabled={saving}>
            <Save className="w-4 h-4 mr-1" /> {saving ? "Salvando..." : "Salvar Alterações"}
          </Button>
        </div>
      </form>
    </div>
  );
}
