import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Download, FileText, BarChart3 } from "lucide-react";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";

const statusLabels: Record<string, string> = {
  estoque: "Estoque", em_uso: "Em Uso", manutencao: "Manutenção", baixado: "Baixado",
};
const tipoLabels: Record<string, string> = {
  pc: "PC", notebook: "Notebook", monitor: "Monitor", impressora: "Impressora",
  periferico: "Periférico", servidor: "Servidor", rede: "Rede", outro: "Outro",
};

type ReportType = "em_uso" | "estoque" | "manutencao" | "baixado" | "valor" | "sem_responsavel" | "all";

const reportOptions: { value: ReportType; label: string; desc: string }[] = [
  { value: "all", label: "Todos os Patrimônios", desc: "Lista completa de todos os equipamentos" },
  { value: "em_uso", label: "Em Uso", desc: "Equipamentos atualmente em uso por funcionários" },
  { value: "estoque", label: "Em Estoque", desc: "Equipamentos disponíveis em estoque" },
  { value: "manutencao", label: "Em Manutenção", desc: "Equipamentos em processo de manutenção" },
  { value: "baixado", label: "Baixados", desc: "Equipamentos que foram baixados" },
  { value: "valor", label: "Valor Patrimonial", desc: "Relatório de valores dos equipamentos" },
  { value: "sem_responsavel", label: "Sem Responsável", desc: "Equipamentos sem responsável atribuído" },
];

export default function RelatoriosPage() {
  const [patrimonios, setPatrimonios] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<ReportType>("all");

  useEffect(() => {
    async function load() {
      const { data } = await supabase.from("patrimonios").select("*, funcionarios(nome, setor)").order("codigo_patrimonial");
      setPatrimonios(data || []);
      setLoading(false);
    }
    load();
  }, []);

  const filtered = patrimonios.filter((p) => {
    if (report === "all") return true;
    if (report === "sem_responsavel") return !p.usuario_atual_id;
    if (report === "valor") return true;
    return p.status === report;
  });

  const totalValue = filtered.reduce((sum, p) => sum + (Number(p.valor_compra) || 0), 0);

  const exportExcel = () => {
    const rows = filtered.map((p) => ({
      "Código": p.codigo_patrimonial,
      "Tipo": tipoLabels[p.tipo] || p.tipo,
      "Descrição": p.descricao || "",
      "Marca": p.marca || "",
      "Modelo": p.modelo || "",
      "Nº Série": p.numero_serie || "",
      "Status": statusLabels[p.status] || p.status,
      "Responsável": p.funcionarios?.nome || "",
      "Setor": p.funcionarios?.setor || "",
      "Local": p.local_atual || "",
      "Valor (R$)": p.valor_compra || 0,
      "Data Compra": p.data_compra || "",
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, "Relatório");
    XLSX.writeFile(wb, `relatorio_${report}_${new Date().toISOString().split("T")[0]}.xlsx`);
    toast.success("Excel exportado!");
  };

  const exportPDF = () => {
    const doc = new jsPDF({ orientation: "landscape" });
    const selectedReport = reportOptions.find((r) => r.value === report);
    doc.setFontSize(16);
    doc.text(`SOMA PRIME - ${selectedReport?.label || "Relatório"}`, 14, 18);
    doc.setFontSize(9);
    doc.text(`Gerado em: ${new Date().toLocaleString("pt-BR")} | ${filtered.length} itens | Valor Total: R$ ${totalValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`, 14, 26);

    let y = 35;
    const headers = ["Código", "Tipo", "Descrição", "Marca/Modelo", "Status", "Responsável", "Valor"];
    const colWidths = [30, 22, 55, 45, 25, 45, 30];
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    headers.forEach((h, i) => {
      const x = 14 + colWidths.slice(0, i).reduce((a, b) => a + b, 0);
      doc.text(h, x, y);
    });
    doc.setFont("helvetica", "normal");
    y += 6;

    filtered.forEach((p) => {
      if (y > 190) { doc.addPage(); y = 20; }
      const row = [
        p.codigo_patrimonial,
        tipoLabels[p.tipo] || p.tipo,
        (p.descricao || "").substring(0, 30),
        [p.marca, p.modelo].filter(Boolean).join(" ").substring(0, 25),
        statusLabels[p.status] || p.status,
        p.funcionarios?.nome || "—",
        p.valor_compra ? `R$ ${Number(p.valor_compra).toLocaleString("pt-BR")}` : "—",
      ];
      row.forEach((cell, i) => {
        const x = 14 + colWidths.slice(0, i).reduce((a, b) => a + b, 0);
        doc.text(cell, x, y);
      });
      y += 5;
    });

    doc.save(`relatorio_${report}_${new Date().toISOString().split("T")[0]}.pdf`);
    toast.success("PDF exportado!");
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Relatórios</h1>
        <p className="page-subtitle">Gere e exporte relatórios do patrimônio</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <Select value={report} onValueChange={(v) => setReport(v as ReportType)}>
          <SelectTrigger className="w-full sm:w-64"><SelectValue /></SelectTrigger>
          <SelectContent>
            {reportOptions.map((r) => (
              <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportExcel} disabled={filtered.length === 0}>
            <Download className="w-4 h-4 mr-1" /> Excel
          </Button>
          <Button variant="outline" onClick={exportPDF} disabled={filtered.length === 0}>
            <FileText className="w-4 h-4 mr-1" /> PDF
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Itens no relatório</p>
            <p className="text-2xl font-bold text-foreground">{loading ? "—" : filtered.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Valor Total</p>
            <p className="text-2xl font-bold text-primary">
              {loading ? "—" : `R$ ${totalValue.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="hidden md:table-cell">Descrição</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden md:table-cell">Responsável</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Carregando...</TableCell></TableRow>
              ) : filtered.length === 0 ? (
                <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Nenhum item encontrado</TableCell></TableRow>
              ) : (
                filtered.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono font-semibold text-primary">{p.codigo_patrimonial}</TableCell>
                    <TableCell>{tipoLabels[p.tipo] || p.tipo}</TableCell>
                    <TableCell className="hidden md:table-cell max-w-[200px] truncate">{p.descricao || "—"}</TableCell>
                    <TableCell><Badge variant="outline" className={
                      p.status === "em_uso" ? "bg-success/15 text-success border-success/30" :
                      p.status === "estoque" ? "bg-info/15 text-info border-info/30" :
                      p.status === "manutencao" ? "bg-warning/15 text-warning border-warning/30" :
                      "bg-destructive/15 text-destructive border-destructive/30"
                    }>{statusLabels[p.status]}</Badge></TableCell>
                    <TableCell className="hidden md:table-cell">{p.funcionarios?.nome || "—"}</TableCell>
                    <TableCell className="text-right">{p.valor_compra ? `R$ ${Number(p.valor_compra).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` : "—"}</TableCell>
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
