import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { Download, Upload, FileSpreadsheet, AlertTriangle } from "lucide-react";
import * as XLSX from "xlsx";

export default function ExportarPage() {
  const { isAdmin } = useAuth();
  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isAdmin) return <div className="text-center py-20 text-muted-foreground">Acesso restrito a administradores</div>;

  const exportData = async () => {
    setExporting(true);
    try {
      const [patRes, funcRes, movRes, upgRes, anexosRes, anexosFuncRes] = await Promise.all([
        supabase.from("patrimonios").select("*"),
        supabase.from("funcionarios").select("*"),
        supabase.from("movimentacoes_patrimonio").select("*"),
        supabase.from("componentes_upgrade").select("*"),
        supabase.from("anexos").select("*"),
        supabase.from("anexos_funcionarios").select("*"),
      ]);

      const wb = XLSX.utils.book_new();

      if (funcRes.data?.length) {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(funcRes.data), "Funcionarios");
      }
      if (patRes.data?.length) {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(patRes.data), "Patrimonios");
      }
      if (movRes.data?.length) {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(movRes.data), "Movimentacoes");
      }
      if (upgRes.data?.length) {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(upgRes.data), "Upgrades");
      }
      if (anexosRes.data?.length) {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(anexosRes.data), "Anexos");
      }
      if (anexosFuncRes.data?.length) {
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(anexosFuncRes.data), "AnexosFuncionarios");
      }

      XLSX.writeFile(wb, `patricontrol_backup_${new Date().toISOString().split("T")[0]}.xlsx`);
      toast.success("Dados exportados com sucesso!");
    } catch (err: any) {
      toast.error("Erro na exportação: " + err.message);
    }
    setExporting(false);
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm(
      "⚠️ ATENÇÃO: A restauração vai INSERIR os dados do backup no banco.\n\n" +
      "Dados duplicados serão ignorados (baseado no ID).\n\n" +
      "Tem certeza que deseja continuar?"
    )) {
      e.target.value = "";
      return;
    }

    setRestoring(true);
    try {
      const data = await file.arrayBuffer();
      const wb = XLSX.read(data);

      let totalInserted = 0;
      let totalSkipped = 0;

      // Restore order: funcionarios first (referenced by patrimonios), then patrimonios, then rest
      const restoreOrder = ["Funcionarios", "Patrimonios", "Movimentacoes", "Upgrades", "Anexos", "AnexosFuncionarios"];
      const tableMap: Record<string, string> = {
        Funcionarios: "funcionarios",
        Patrimonios: "patrimonios",
        Movimentacoes: "movimentacoes_patrimonio",
        Upgrades: "componentes_upgrade",
        Anexos: "anexos",
        AnexosFuncionarios: "anexos_funcionarios",
      };

      for (const sheetName of restoreOrder) {
        if (!wb.SheetNames.includes(sheetName)) continue;
        const ws = wb.Sheets[sheetName];
        const rows: any[] = XLSX.utils.sheet_to_json(ws);
        if (!rows.length) continue;

        const tableName = tableMap[sheetName];
        if (!tableName) continue;

        // Insert in batches of 50
        for (let i = 0; i < rows.length; i += 50) {
          const batch = rows.slice(i, i + 50);
          const { error, data: inserted } = await supabase
            .from(tableName as any)
            .upsert(batch as any, { onConflict: "id", ignoreDuplicates: true });

          if (error) {
            console.warn(`Erro ao restaurar ${sheetName} (lote ${i}):`, error.message);
            totalSkipped += batch.length;
          } else {
            totalInserted += batch.length;
          }
        }
      }

      toast.success(`Restauração concluída! ${totalInserted} registros processados, ${totalSkipped} ignorados/erros.`);
    } catch (err: any) {
      toast.error("Erro na restauração: " + err.message);
    }
    setRestoring(false);
    e.target.value = "";
  };

  return (
    <div className="animate-fade-in max-w-2xl">
      <div className="page-header">
        <h1 className="page-title">Exportar / Restaurar Dados</h1>
        <p className="page-subtitle">Backup e restauração do sistema</p>
      </div>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-success/15 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5 text-success" />
              </div>
              <div>
                <CardTitle className="text-base">Exportar Backup</CardTitle>
                <CardDescription>Exporta todos os dados: patrimônios, funcionários, movimentações, upgrades e anexos</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Button onClick={exportData} disabled={exporting} className="w-full sm:w-auto">
              <Download className="w-4 h-4 mr-1" /> {exporting ? "Exportando..." : "Exportar Dados"}
            </Button>
            <p className="text-xs text-muted-foreground mt-4">
              Recomendamos exportação periódica dos dados para backup adicional.
            </p>
          </CardContent>
        </Card>

        <Card className="border-warning/30">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-warning/15 flex items-center justify-center">
                <Upload className="w-5 h-5 text-warning" />
              </div>
              <div>
                <CardTitle className="text-base">Restaurar Backup</CardTitle>
                <CardDescription>Restaura dados a partir de um arquivo de backup exportado anteriormente</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-2 p-3 rounded-lg bg-warning/10 border border-warning/20">
              <AlertTriangle className="w-4 h-4 text-warning mt-0.5 flex-shrink-0" />
              <div className="text-xs text-muted-foreground">
                <p className="font-medium text-foreground mb-1">Atenção:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  <li>Use apenas arquivos gerados pela função de exportação deste sistema</li>
                  <li>Registros com IDs já existentes serão ignorados (sem duplicação)</li>
                  <li>Movimentações são imutáveis — serão restauradas mas não podem ser editadas</li>
                </ul>
              </div>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={handleRestore}
                disabled={restoring}
              />
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={restoring}
                className="w-full sm:w-auto border-warning/30 hover:bg-warning/10"
              >
                <Upload className="w-4 h-4 mr-1" /> {restoring ? "Restaurando..." : "Selecionar Arquivo de Backup"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
