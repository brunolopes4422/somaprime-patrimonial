import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patrimonio: any;
  onSuccess: () => void;
}

export function MovimentacaoRapidaDialog({ open, onOpenChange, patrimonio, onSuccess }: Props) {
  const { user } = useAuth();
  const [tipo, setTipo] = useState("transferencia");
  const [funcionarios, setFuncionarios] = useState<any[]>([]);
  const [destinoId, setDestinoId] = useState("");
  const [novoLocal, setNovoLocal] = useState("");
  const [descricao, setDescricao] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      supabase.from("funcionarios").select("id, nome").eq("ativo", true)
        .then(({ data }) => setFuncionarios(data || []));
      setDescricao("");
      setDestinoId("");
      setNovoLocal("");
    }
  }, [open]);

  const handleSubmit = async () => {
    if (!descricao.trim()) { toast.error("Descrição obrigatória"); return; }
    setSaving(true);

    const updates: any = {};
    let tipoMov = tipo as string;

    if (tipo === "transferencia") {
      if (!destinoId) { toast.error("Selecione o destinatário"); setSaving(false); return; }
      updates.usuario_atual_id = destinoId;
      updates.status = "em_uso";
    } else if (tipo === "devolucao") {
      updates.usuario_atual_id = null;
      updates.status = "estoque";
    } else if (tipo === "manutencao") {
      updates.status = "manutencao";
    } else if (tipo === "baixa") {
      updates.status = "baixado";
    }

    if (novoLocal) updates.local_atual = novoLocal;

    // Update patrimonio
    const { error: updateError } = await supabase
      .from("patrimonios")
      .update(updates)
      .eq("id", patrimonio.id);

    if (updateError) { toast.error(updateError.message); setSaving(false); return; }

    // Insert movement
    await supabase.from("movimentacoes_patrimonio").insert({
      patrimonio_id: patrimonio.id,
      tipo_movimentacao: tipoMov as any,
      usuario_origem_id: patrimonio.usuario_atual_id,
      usuario_destino_id: tipo === "transferencia" ? destinoId : null,
      descricao_evento: descricao,
      config_antes: { status: patrimonio.status, local: patrimonio.local_atual, responsavel_id: patrimonio.usuario_atual_id },
      config_depois: { ...updates },
      criado_por_auth_id: user?.id,
    });

    toast.success("Movimentação registrada!");
    setSaving(false);
    onOpenChange(false);
    onSuccess();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Movimentar Patrimônio</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Tipo de Movimentação</Label>
            <Select value={tipo} onValueChange={setTipo}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="transferencia">Transferência</SelectItem>
                <SelectItem value="devolucao">Devolução</SelectItem>
                <SelectItem value="manutencao">Enviar p/ Manutenção</SelectItem>
                <SelectItem value="baixa">Dar Baixa</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {tipo === "transferencia" && (
            <div className="space-y-2">
              <Label>Novo Responsável</Label>
              <Select value={destinoId} onValueChange={setDestinoId}>
                <SelectTrigger><SelectValue placeholder="Selecionar funcionário" /></SelectTrigger>
                <SelectContent>
                  {funcionarios.map((f) => <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="space-y-2">
            <Label>Novo Local (opcional)</Label>
            <Input value={novoLocal} onChange={(e) => setNovoLocal(e.target.value)} placeholder="Ex: Sala 301" />
          </div>

          <div className="space-y-2">
            <Label>Descrição *</Label>
            <Textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} rows={3} placeholder="Descreva o motivo da movimentação" />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={saving}>
              {saving ? "Salvando..." : "Registrar"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
