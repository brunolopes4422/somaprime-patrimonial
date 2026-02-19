import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, QrCode, FileText, ArrowRightLeft, Cpu, Calendar, MapPin, User } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { MovimentacaoRapidaDialog } from "@/components/MovimentacaoRapidaDialog";
import { TermoDialog } from "@/components/TermoDialog";
import { AnexosManager } from "@/components/AnexosManager";

const statusLabels: Record<string, string> = {
  estoque: "Estoque", em_uso: "Em Uso", manutencao: "Manutenção", baixado: "Baixado",
};
const statusColors: Record<string, string> = {
  estoque: "bg-info/15 text-info border-info/30",
  em_uso: "bg-success/15 text-success border-success/30",
  manutencao: "bg-warning/15 text-warning border-warning/30",
  baixado: "bg-destructive/15 text-destructive border-destructive/30",
};
const tipoLabels: Record<string, string> = {
  pc: "PC", notebook: "Notebook", monitor: "Monitor", impressora: "Impressora",
  periferico: "Periférico", servidor: "Servidor", rede: "Rede", outro: "Outro",
};
const movLabels: Record<string, string> = {
  cadastro: "Cadastro", entrega: "Entrega", transferencia: "Transferência",
  devolucao: "Devolução", upgrade: "Upgrade", manutencao: "Manutenção",
  baixa: "Baixa", edicao_config: "Edição Config",
};

export default function PatrimonioDetalhePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { canWrite } = useAuth();
  const [patrimonio, setPatrimonio] = useState<any>(null);
  const [movimentacoes, setMovimentacoes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showMov, setShowMov] = useState(false);
  const [showTermo, setShowTermo] = useState(false);

  const load = async () => {
    if (!id) return;
    const { data: p } = await supabase
      .from("patrimonios")
      .select("*, funcionarios(id, nome, setor, cargo)")
      .eq("id", id)
      .maybeSingle();
    setPatrimonio(p);

    const { data: movs } = await supabase
      .from("movimentacoes_patrimonio")
      .select("*, origem:usuario_origem_id(nome), destino:usuario_destino_id(nome)")
      .eq("patrimonio_id", id)
      .order("created_at", { ascending: false });
    setMovimentacoes(movs || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [id]);

  if (loading) return <div className="flex items-center justify-center py-20 text-muted-foreground">Carregando...</div>;
  if (!patrimonio) return <div className="text-center py-20 text-muted-foreground">Patrimônio não encontrado</div>;

  const qrUrl = `${window.location.origin}/patrimonios/${patrimonio.id}`;

  return (
    <div className="animate-fade-in max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/patrimonios")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="page-title font-mono">{patrimonio.codigo_patrimonial}</h1>
            <p className="page-subtitle">{patrimonio.descricao || tipoLabels[patrimonio.tipo]}</p>
          </div>
          <Badge variant="outline" className={statusColors[patrimonio.status]}>
            {statusLabels[patrimonio.status]}
          </Badge>
        </div>
        {canWrite && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate(`/patrimonios/${id}/editar`)}>
              <Cpu className="w-4 h-4 mr-1" /> Editar
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowMov(true)}>
              <ArrowRightLeft className="w-4 h-4 mr-1" /> Movimentar
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowTermo(true)}>
              <FileText className="w-4 h-4 mr-1" /> Termo
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Informações Gerais</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                <InfoItem label="Tipo" value={tipoLabels[patrimonio.tipo]} />
                <InfoItem label="Marca" value={patrimonio.marca} />
                <InfoItem label="Modelo" value={patrimonio.modelo} />
                <InfoItem label="Nº Série" value={patrimonio.numero_serie} />
                <InfoItem label="Fornecedor" value={patrimonio.fornecedor} />
                <InfoItem label="Valor" value={patrimonio.valor_compra ? `R$ ${Number(patrimonio.valor_compra).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` : null} />
                <InfoItem label="Data Compra" value={patrimonio.data_compra} />
                <InfoItem label="Local" value={patrimonio.local_atual} icon={<MapPin className="w-3 h-3" />} />
                <InfoItem
                  label="Responsável"
                  value={patrimonio.funcionarios?.nome}
                  icon={<User className="w-3 h-3" />}
                  sub={patrimonio.funcionarios ? `${patrimonio.funcionarios.cargo || ""} - ${patrimonio.funcionarios.setor || ""}` : undefined}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Cpu className="w-4 h-4" /> Configuração Técnica</CardTitle></CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <InfoItem label="CPU" value={patrimonio.cpu} />
                <InfoItem label="RAM" value={patrimonio.ram} />
                <InfoItem label="Armazenamento" value={patrimonio.armazenamento} />
                <InfoItem label="Sistema Op." value={patrimonio.sistema_operacional} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><Calendar className="w-4 h-4" /> Histórico de Movimentações</CardTitle></CardHeader>
            <CardContent>
              {movimentacoes.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma movimentação registrada</p>
              ) : (
                <div className="space-y-4">
                  {movimentacoes.map((m) => (
                    <div key={m.id} className="flex gap-3">
                      <div className="flex flex-col items-center">
                        <div className="w-2.5 h-2.5 rounded-full bg-primary mt-1.5" />
                        <div className="w-px flex-1 bg-border" />
                      </div>
                      <div className="flex-1 pb-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="secondary" className="text-xs">{movLabels[m.tipo_movimentacao] || m.tipo_movimentacao}</Badge>
                          <span className="text-xs text-muted-foreground">
                            {new Date(m.created_at).toLocaleString("pt-BR")}
                          </span>
                        </div>
                        <p className="text-sm mt-1">{m.descricao_evento}</p>
                        {m.origem?.nome && <p className="text-xs text-muted-foreground">De: {m.origem.nome}</p>}
                        {m.destino?.nome && <p className="text-xs text-muted-foreground">Para: {m.destino.nome}</p>}
                        {m.criado_por_auth_id && <p className="text-xs text-muted-foreground">Registrado no sistema</p>}
                        {m.config_antes && m.config_depois && (
                          <details className="mt-2">
                            <summary className="text-xs text-primary cursor-pointer">Ver alterações</summary>
                            <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
                              <div className="p-2 rounded bg-destructive/5 border border-destructive/20">
                                <p className="font-medium mb-1">Antes</p>
                                <pre className="whitespace-pre-wrap">{JSON.stringify(m.config_antes, null, 2)}</pre>
                              </div>
                              <div className="p-2 rounded bg-success/5 border border-success/20">
                                <p className="font-medium mb-1">Depois</p>
                                <pre className="whitespace-pre-wrap">{JSON.stringify(m.config_depois, null, 2)}</pre>
                              </div>
                            </div>
                          </details>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <AnexosManager entityId={id!} entityType="patrimonio" />
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base flex items-center gap-2"><QrCode className="w-4 h-4" /> QR Code</CardTitle></CardHeader>
            <CardContent className="flex flex-col items-center">
              <QRCodeSVG value={qrUrl} size={160} />
              <p className="text-xs text-muted-foreground mt-3 text-center break-all">{patrimonio.codigo_patrimonial}</p>
            </CardContent>
          </Card>

          {patrimonio.observacoes && (
            <Card>
              <CardHeader><CardTitle className="text-base">Observações</CardTitle></CardHeader>
              <CardContent><p className="text-sm">{patrimonio.observacoes}</p></CardContent>
            </Card>
          )}
        </div>
      </div>

      <MovimentacaoRapidaDialog
        open={showMov}
        onOpenChange={setShowMov}
        patrimonio={patrimonio}
        onSuccess={load}
      />

      <TermoDialog
        open={showTermo}
        onOpenChange={setShowTermo}
        patrimonio={patrimonio}
      />
    </div>
  );
}

function InfoItem({ label, value, icon, sub }: { label: string; value?: string | null; icon?: React.ReactNode; sub?: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground mb-0.5">{label}</p>
      <p className="font-medium flex items-center gap-1">
        {icon} {value || "—"}
      </p>
      {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}
