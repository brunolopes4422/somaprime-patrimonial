import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus } from "lucide-react";

const tipoLabels: Record<string, string> = {
  ram: "RAM", ssd: "SSD", hd: "HD", gpu: "GPU", fonte: "Fonte", placa_mae: "Placa Mãe", outro: "Outro",
};

export default function UpgradesPage() {
  const [upgrades, setUpgrades] = useState<any[]>([]);
  const [patrimonios, setPatrimonios] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const { canWrite, user } = useAuth();
  const [form, setForm] = useState({
    patrimonio_id: "", tipo_componente: "ram", descricao: "", capacidade: "",
    data_instalacao: "", valor: "", observacao: "",
  });

  const load = async () => {
    const { data } = await supabase.from("componentes_upgrade")
      .select("*, patrimonios(codigo_patrimonial)")
      .order("created_at", { ascending: false });
    setUpgrades(data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
    supabase.from("patrimonios").select("id, codigo_patrimonial").then(({ data }) => setPatrimonios(data || []));
  }, []);

  const handleSave = async () => {
    if (!form.patrimonio_id || !form.descricao.trim()) { toast.error("Patrimônio e descrição obrigatórios"); return; }
    const payload: any = {
      ...form,
      valor: form.valor ? parseFloat(form.valor) : null,
      data_instalacao: form.data_instalacao || null,
    };
    const { error } = await supabase.from("componentes_upgrade").insert(payload);
    if (error) { toast.error(error.message); return; }

    // Log movement
    await supabase.from("movimentacoes_patrimonio").insert({
      patrimonio_id: form.patrimonio_id,
      tipo_movimentacao: "upgrade" as any,
      descricao_evento: `Upgrade: ${tipoLabels[form.tipo_componente]} - ${form.descricao}`,
      config_depois: { componente: form.tipo_componente, descricao: form.descricao, capacidade: form.capacidade },
      criado_por_auth_id: user?.id,
    });

    toast.success("Upgrade registrado!");
    setDialogOpen(false);
    load();
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Upgrades</h1>
          <p className="page-subtitle">Registro de componentes instalados/trocados</p>
        </div>
        {canWrite && (
          <Button onClick={() => { setForm({ patrimonio_id: "", tipo_componente: "ram", descricao: "", capacidade: "", data_instalacao: "", valor: "", observacao: "" }); setDialogOpen(true); }}>
            <Plus className="w-4 h-4 mr-1" /> Registrar Upgrade
          </Button>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Patrimônio</TableHead>
              <TableHead>Componente</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead className="hidden md:table-cell">Capacidade</TableHead>
              <TableHead className="hidden md:table-cell">Data</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Carregando...</TableCell></TableRow>
            ) : upgrades.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-mono text-primary font-semibold">{u.patrimonios?.codigo_patrimonial}</TableCell>
                <TableCell>{tipoLabels[u.tipo_componente] || u.tipo_componente}</TableCell>
                <TableCell>{u.descricao}</TableCell>
                <TableCell className="hidden md:table-cell">{u.capacidade || "—"}</TableCell>
                <TableCell className="hidden md:table-cell">{u.data_instalacao || "—"}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Registrar Upgrade</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Patrimônio *</Label>
              <Select value={form.patrimonio_id} onValueChange={(v) => setForm({ ...form, patrimonio_id: v })}>
                <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                <SelectContent>{patrimonios.map((p) => <SelectItem key={p.id} value={p.id}>{p.codigo_patrimonial}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Componente</Label>
              <Select value={form.tipo_componente} onValueChange={(v) => setForm({ ...form, tipo_componente: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(tipoLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label>Descrição *</Label><Input value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Capacidade</Label><Input value={form.capacidade} onChange={(e) => setForm({ ...form, capacidade: e.target.value })} placeholder="Ex: 16GB" /></div>
              <div className="space-y-2"><Label>Valor (R$)</Label><Input type="number" step="0.01" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} /></div>
            </div>
            <div className="space-y-2"><Label>Data Instalação</Label><Input type="date" value={form.data_instalacao} onChange={(e) => setForm({ ...form, data_instalacao: e.target.value })} /></div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave}>Salvar</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
