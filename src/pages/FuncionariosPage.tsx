import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Plus, Pencil, Eye } from "lucide-react";

export default function FuncionariosPage() {
  const navigate = useNavigate();
  const [funcionarios, setFuncionarios] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ nome: "", email: "", setor: "", cargo: "" });
  const { canWrite } = useAuth();

  const load = async () => {
    const { data } = await supabase.from("funcionarios").select("*").order("nome");
    setFuncionarios(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openNew = () => { setEditing(null); setForm({ nome: "", email: "", setor: "", cargo: "" }); setDialogOpen(true); };
  const openEdit = (f: any) => { setEditing(f); setForm({ nome: f.nome, email: f.email || "", setor: f.setor || "", cargo: f.cargo || "" }); setDialogOpen(true); };

  const handleSave = async () => {
    if (!form.nome.trim()) { toast.error("Nome obrigatório"); return; }
    if (editing) {
      const { error } = await supabase.from("funcionarios").update(form).eq("id", editing.id);
      if (error) { toast.error(error.message); return; }
      toast.success("Funcionário atualizado");
    } else {
      const { error } = await supabase.from("funcionarios").insert(form);
      if (error) { toast.error(error.message); return; }
      toast.success("Funcionário cadastrado");
    }
    setDialogOpen(false);
    load();
  };

  const toggleAtivo = async (f: any) => {
    await supabase.from("funcionarios").update({ ativo: !f.ativo }).eq("id", f.id);
    load();
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Funcionários</h1>
          <p className="page-subtitle">{funcionarios.length} funcionário(s)</p>
        </div>
        {canWrite && (
          <Button onClick={openNew}><Plus className="w-4 h-4 mr-1" /> Novo</Button>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead className="hidden md:table-cell">Email</TableHead>
              <TableHead>Setor</TableHead>
              <TableHead className="hidden md:table-cell">Cargo</TableHead>
              <TableHead>Status</TableHead>
              {canWrite && <TableHead className="w-12"></TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Carregando...</TableCell></TableRow>
            ) : funcionarios.map((f) => (
              <TableRow key={f.id} className="cursor-pointer hover:bg-muted/40" onClick={() => navigate(`/funcionarios/${f.id}`)}>
                <TableCell className="font-medium">{f.nome}</TableCell>
                <TableCell className="hidden md:table-cell">{f.email || "—"}</TableCell>
                <TableCell>{f.setor || "—"}</TableCell>
                <TableCell className="hidden md:table-cell">{f.cargo || "—"}</TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={f.ativo ? "bg-success/15 text-success border-success/30 cursor-pointer" : "bg-muted text-muted-foreground cursor-pointer"}
                    onClick={(e) => { e.stopPropagation(); canWrite && toggleAtivo(f); }}
                  >
                    {f.ativo ? "Ativo" : "Inativo"}
                  </Badge>
                </TableCell>
                {canWrite && (
                  <TableCell>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); openEdit(f); }}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Eye className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>{editing ? "Editar" : "Novo"} Funcionário</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label>Nome *</Label><Input value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
            <div className="space-y-2"><Label>Email</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Setor</Label><Input value={form.setor} onChange={(e) => setForm({ ...form, setor: e.target.value })} /></div>
              <div className="space-y-2"><Label>Cargo</Label><Input value={form.cargo} onChange={(e) => setForm({ ...form, cargo: e.target.value })} /></div>
            </div>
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
