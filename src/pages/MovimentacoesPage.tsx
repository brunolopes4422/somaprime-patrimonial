import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

const movLabels: Record<string, string> = {
  cadastro: "Cadastro", entrega: "Entrega", transferencia: "Transferência",
  devolucao: "Devolução", upgrade: "Upgrade", manutencao: "Manutenção",
  baixa: "Baixa", edicao_config: "Edição Config",
};

export default function MovimentacoesPage() {
  const [movs, setMovs] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("movimentacoes_patrimonio")
        .select("*, patrimonios(codigo_patrimonial), origem:usuario_origem_id(nome), destino:usuario_destino_id(nome)")
        .order("created_at", { ascending: false })
        .limit(500);
      setMovs(data || []);
      setLoading(false);
    }
    load();
  }, []);

  const filtered = movs.filter((m) =>
    !search ||
    m.patrimonios?.codigo_patrimonial?.toLowerCase().includes(search.toLowerCase()) ||
    m.descricao_evento?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Movimentações</h1>
        <p className="page-subtitle">Histórico imutável de todas as movimentações</p>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Buscar por código ou descrição..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 max-w-md" />
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Patrimônio</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="hidden md:table-cell">Descrição</TableHead>
                <TableHead className="hidden lg:table-cell">De → Para</TableHead>
                <TableHead className="hidden md:table-cell">Por</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Nenhuma movimentação</TableCell></TableRow>
              ) : filtered.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="text-xs whitespace-nowrap">{new Date(m.created_at).toLocaleString("pt-BR")}</TableCell>
                  <TableCell className="font-mono text-primary font-semibold">{m.patrimonios?.codigo_patrimonial}</TableCell>
                  <TableCell><Badge variant="secondary">{movLabels[m.tipo_movimentacao] || m.tipo_movimentacao}</Badge></TableCell>
                  <TableCell className="hidden md:table-cell max-w-[200px] truncate">{m.descricao_evento || "—"}</TableCell>
                  <TableCell className="hidden lg:table-cell text-xs">
                    {m.origem?.nome || "—"} → {m.destino?.nome || "—"}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-xs">{m.criado_por_auth_id ? "Registrado" : "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
