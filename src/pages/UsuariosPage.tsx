import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, Shield, UserCheck, Eye, Pencil, Trash2 } from "lucide-react";

export default function UsuariosPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAdmin } = useAuth();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [inviteForm, setInviteForm] = useState({ email: "", nome: "", role: "consulta" });
  const [editForm, setEditForm] = useState({ nome: "" });
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    const { data: roles } = await supabase.from("user_roles").select("*");
    // Fetch profiles separately
    const { data: profiles } = await supabase.from("profiles").select("user_id, nome, email");
    const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));
    const merged = (roles || []).map(r => ({ ...r, profiles: profileMap.get(r.user_id) || null }));
    setUsers(merged);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const callManageUsers = async (body: any) => {
    const { data: { session } } = await supabase.auth.getSession();
    const res = await supabase.functions.invoke("manage-users", {
      body,
      headers: { Authorization: `Bearer ${session?.access_token}` },
    });
    return res;
  };

  const handleInvite = async () => {
    if (!inviteForm.email.trim()) { toast.error("Email obrigatório"); return; }
    setSubmitting(true);
    const { data, error } = await callManageUsers({
      action: "invite",
      email: inviteForm.email,
      nome: inviteForm.nome || inviteForm.email.split("@")[0],
      role: inviteForm.role,
    });
    if (error || data?.error) {
      toast.error(data?.error || error?.message || "Erro ao convidar usuário");
    } else {
      toast.success(`Usuário ${inviteForm.email} criado com sucesso!`);
      setInviteOpen(false);
      setInviteForm({ email: "", nome: "", role: "consulta" });
      load();
    }
    setSubmitting(false);
  };

  const updateRole = async (userId: string, newRole: "admin" | "gestor" | "consulta") => {
    const { error } = await supabase.from("user_roles").update({ role: newRole }).eq("user_id", userId);
    if (error) { toast.error(error.message); return; }
    toast.success("Papel atualizado!");
    load();
  };

  const openEdit = (u: any) => {
    setEditingUser(u);
    setEditForm({ nome: u.profiles?.nome || "" });
    setEditOpen(true);
  };

  const handleEdit = async () => {
    if (!editForm.nome.trim()) { toast.error("Nome obrigatório"); return; }
    setSubmitting(true);
    const { data, error } = await callManageUsers({
      action: "update_profile",
      user_id: editingUser.user_id,
      nome: editForm.nome,
    });
    if (error || data?.error) {
      toast.error(data?.error || error?.message || "Erro ao atualizar");
    } else {
      toast.success("Nome atualizado!");
      setEditOpen(false);
      load();
    }
    setSubmitting(false);
  };

  const handleDelete = async (userId: string, userName: string) => {
    if (!confirm(`Tem certeza que deseja EXCLUIR permanentemente o usuário "${userName}"? Esta ação não pode ser desfeita.`)) return;
    const { data, error } = await callManageUsers({
      action: "delete_user",
      user_id: userId,
    });
    if (error || data?.error) {
      toast.error(data?.error || error?.message || "Erro ao excluir");
    } else {
      toast.success("Usuário excluído!");
      load();
    }
  };

  if (!isAdmin) return <div className="text-center py-20 text-muted-foreground">Acesso restrito a administradores</div>;

  const roleColors: Record<string, string> = {
    admin: "bg-destructive/15 text-destructive border-destructive/30",
    gestor: "bg-warning/15 text-warning border-warning/30",
    consulta: "bg-info/15 text-info border-info/30",
  };
  const roleIcons: Record<string, any> = { admin: Shield, gestor: UserCheck, consulta: Eye };
  const roleLabels: Record<string, string> = { admin: "Admin", gestor: "Gestor", consulta: "Consulta" };

  const counts = { admin: 0, gestor: 0, consulta: 0 };
  users.forEach((u) => { if (counts[u.role as keyof typeof counts] !== undefined) counts[u.role as keyof typeof counts]++; });

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Gerenciar Usuários</h1>
          <p className="page-subtitle">Controle de acesso ao sistema — {users.length} usuário(s)</p>
        </div>
        <Button onClick={() => setInviteOpen(true)}>
          <Plus className="w-4 h-4 mr-1" /> Adicionar Usuário
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {(["admin", "gestor", "consulta"] as const).map((r) => {
          const Icon = roleIcons[r];
          return (
            <Card key={r}>
              <CardContent className="pt-4 flex items-center gap-3">
                <Icon className="w-5 h-5 text-muted-foreground" />
                <div>
                  <p className="text-2xl font-bold">{counts[r]}</p>
                  <p className="text-xs text-muted-foreground">{roleLabels[r]}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Papel</TableHead>
              <TableHead>Alterar Papel</TableHead>
              <TableHead className="w-28">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Carregando...</TableCell></TableRow>
            ) : users.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Nenhum usuário cadastrado</TableCell></TableRow>
            ) : users.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-medium">{u.profiles?.nome || "—"}</TableCell>
                <TableCell className="text-muted-foreground">{u.profiles?.email || "—"}</TableCell>
                <TableCell>
                  <Badge variant="outline" className={roleColors[u.role]}>{roleLabels[u.role]}</Badge>
                </TableCell>
                <TableCell>
                  <Select value={u.role} onValueChange={(v) => updateRole(u.user_id, v as any)}>
                    <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="gestor">Gestor</SelectItem>
                      <SelectItem value="consulta">Consulta</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(u)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(u.user_id, u.profiles?.nome || "usuário")}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Invite Dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Adicionar Usuário</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input value={inviteForm.nome} onChange={(e) => setInviteForm({ ...inviteForm, nome: e.target.value })} placeholder="Nome completo" />
            </div>
            <div className="space-y-2">
              <Label>Email *</Label>
              <Input type="email" value={inviteForm.email} onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })} placeholder="email@empresa.com" />
            </div>
            <div className="space-y-2">
              <Label>Papel</Label>
              <Select value={inviteForm.role} onValueChange={(v) => setInviteForm({ ...inviteForm, role: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin — Acesso total</SelectItem>
                  <SelectItem value="gestor">Gestor — Cadastro e movimentação</SelectItem>
                  <SelectItem value="consulta">Consulta — Apenas leitura</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">
              O usuário será criado com uma senha temporária. Ele precisará usar "Esqueci minha senha" para definir sua própria senha no primeiro acesso.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setInviteOpen(false)}>Cancelar</Button>
              <Button onClick={handleInvite} disabled={submitting}>
                {submitting ? "Criando..." : "Criar Usuário"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Editar Usuário</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Email</Label>
              <Input value={editingUser?.profiles?.email || ""} disabled className="bg-muted" />
            </div>
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input value={editForm.nome} onChange={(e) => setEditForm({ ...editForm, nome: e.target.value })} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditOpen(false)}>Cancelar</Button>
              <Button onClick={handleEdit} disabled={submitting}>
                {submitting ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
