import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Eye } from "lucide-react";

const statusColors: Record<string, string> = {
  estoque: "bg-info/15 text-info border-info/30",
  em_uso: "bg-success/15 text-success border-success/30",
  manutencao: "bg-warning/15 text-warning border-warning/30",
  baixado: "bg-destructive/15 text-destructive border-destructive/30",
};
const statusLabels: Record<string, string> = {
  estoque: "Estoque", em_uso: "Em Uso", manutencao: "Manutenção", baixado: "Baixado",
};
const tipoLabels: Record<string, string> = {
  pc: "PC", notebook: "Notebook", monitor: "Monitor", impressora: "Impressora",
  periferico: "Periférico", servidor: "Servidor", rede: "Rede", outro: "Outro",
};

export default function PatrimoniosPage() {
  const [patrimonios, setPatrimonios] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [searchParams] = useSearchParams();
  const [filterStatus, setFilterStatus] = useState<string>(searchParams.get("status") || "all");
  const [filterTipo, setFilterTipo] = useState<string>(searchParams.get("tipo") || "all");
  const [loading, setLoading] = useState(true);
  const { canWrite } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("patrimonios")
        .select("*, funcionarios(nome)")
        .order("created_at", { ascending: false });
      setPatrimonios(data || []);
      setLoading(false);
    }
    load();
  }, []);

  // Sync from URL params
  useEffect(() => {
    const s = searchParams.get("status");
    const t = searchParams.get("tipo");
    if (s) setFilterStatus(s);
    if (t) setFilterTipo(t);
  }, [searchParams]);

  const filtered = patrimonios.filter((p) => {
    const matchSearch = !search ||
      p.codigo_patrimonial?.toLowerCase().includes(search.toLowerCase()) ||
      p.descricao?.toLowerCase().includes(search.toLowerCase()) ||
      p.numero_serie?.toLowerCase().includes(search.toLowerCase()) ||
      p.funcionarios?.nome?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "all" 
      ? true 
      : filterStatus === "sem_responsavel" 
        ? !p.usuario_atual_id 
        : p.status === filterStatus;
    const matchTipo = filterTipo === "all" || p.tipo === filterTipo;
    return matchSearch && matchStatus && matchTipo;
  });

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Patrimônios</h1>
          <p className="page-subtitle">{filtered.length} equipamento(s) encontrado(s)</p>
        </div>
        {canWrite && (
          <Button onClick={() => navigate("/patrimonios/novo")}>
            <Plus className="w-4 h-4 mr-1" /> Cadastrar
          </Button>
        )}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Buscar por código, descrição, série, responsável..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos status</SelectItem>
            <SelectItem value="estoque">Estoque</SelectItem>
            <SelectItem value="em_uso">Em Uso</SelectItem>
            <SelectItem value="manutencao">Manutenção</SelectItem>
            <SelectItem value="baixado">Baixado</SelectItem>
            <SelectItem value="sem_responsavel">Sem Responsável</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterTipo} onValueChange={setFilterTipo}>
          <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="Tipo" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos tipos</SelectItem>
            {Object.entries(tipoLabels).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="hidden md:table-cell">Descrição</TableHead>
                <TableHead className="hidden lg:table-cell">Marca/Modelo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Responsável</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Nenhum patrimônio encontrado</TableCell></TableRow>
              ) : (
                filtered.map((p) => (
                  <TableRow key={p.id} className="cursor-pointer hover:bg-muted/40" onClick={() => navigate(`/patrimonios/${p.id}`)}>
                    <TableCell className="font-mono font-semibold text-primary">{p.codigo_patrimonial}</TableCell>
                    <TableCell>{tipoLabels[p.tipo] || p.tipo}</TableCell>
                    <TableCell className="hidden md:table-cell max-w-[200px] truncate">{p.descricao || "—"}</TableCell>
                    <TableCell className="hidden lg:table-cell">{[p.marca, p.modelo].filter(Boolean).join(" ") || "—"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={statusColors[p.status]}>
                        {statusLabels[p.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{p.funcionarios?.nome || "—"}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
