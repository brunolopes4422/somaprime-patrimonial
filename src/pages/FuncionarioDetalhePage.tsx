import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, User, Mail, Building, Briefcase } from "lucide-react";
import { AnexosManager } from "@/components/AnexosManager";

export default function FuncionarioDetalhePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [funcionario, setFuncionario] = useState<any>(null);
  const [patrimonios, setPatrimonios] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [{ data: f }, { data: pats }] = await Promise.all([
        supabase.from("funcionarios").select("*").eq("id", id).maybeSingle(),
        supabase.from("patrimonios").select("id, codigo_patrimonial, tipo, descricao, status").eq("usuario_atual_id", id!),
      ]);
      setFuncionario(f);
      setPatrimonios(pats || []);
      setLoading(false);
    }
    load();
  }, [id]);

  if (loading) return <div className="flex items-center justify-center py-20 text-muted-foreground">Carregando...</div>;
  if (!funcionario) return <div className="text-center py-20 text-muted-foreground">Funcionário não encontrado</div>;

  const statusLabels: Record<string, string> = { estoque: "Estoque", em_uso: "Em Uso", manutencao: "Manutenção", baixado: "Baixado" };
  const tipoLabels: Record<string, string> = { pc: "PC", notebook: "Notebook", monitor: "Monitor", impressora: "Impressora", periferico: "Periférico", servidor: "Servidor", rede: "Rede", outro: "Outro" };

  return (
    <div className="animate-fade-in max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate("/funcionarios")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div>
          <h1 className="page-title">{funcionario.nome}</h1>
          <p className="page-subtitle">{funcionario.cargo || ""} {funcionario.setor ? `— ${funcionario.setor}` : ""}</p>
        </div>
        <Badge variant="outline" className={funcionario.ativo ? "bg-success/15 text-success border-success/30" : "bg-muted text-muted-foreground"}>
          {funcionario.ativo ? "Ativo" : "Inativo"}
        </Badge>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Informações</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Nome</p>
                <p className="font-medium flex items-center gap-1"><User className="w-3 h-3" /> {funcionario.nome}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Email</p>
                <p className="font-medium flex items-center gap-1"><Mail className="w-3 h-3" /> {funcionario.email || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Setor</p>
                <p className="font-medium flex items-center gap-1"><Building className="w-3 h-3" /> {funcionario.setor || "—"}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Cargo</p>
                <p className="font-medium flex items-center gap-1"><Briefcase className="w-3 h-3" /> {funcionario.cargo || "—"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {patrimonios.length > 0 && (
          <Card>
            <CardHeader><CardTitle className="text-base">Patrimônios Atribuídos ({patrimonios.length})</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {patrimonios.map((p) => (
                    <TableRow key={p.id} className="cursor-pointer hover:bg-muted/40" onClick={() => navigate(`/patrimonios/${p.id}`)}>
                      <TableCell className="font-mono font-semibold text-primary">{p.codigo_patrimonial}</TableCell>
                      <TableCell>{tipoLabels[p.tipo] || p.tipo}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{p.descricao || "—"}</TableCell>
                      <TableCell>{statusLabels[p.status]}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        <AnexosManager entityId={id!} entityType="funcionario" />
      </div>
    </div>
  );
}
