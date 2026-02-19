import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Monitor, Box, Wrench, XCircle, Users, AlertTriangle } from "lucide-react";

interface Stats {
  total: number;
  em_uso: number;
  estoque: number;
  manutencao: number;
  baixado: number;
  sem_responsavel: number;
  valor_total: number;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<Stats>({ total: 0, em_uso: 0, estoque: 0, manutencao: 0, baixado: 0, sem_responsavel: 0, valor_total: 0 });
  const [byType, setByType] = useState<{ tipo: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: patrimonios } = await supabase.from("patrimonios").select("status, tipo, usuario_atual_id, valor_compra");
      if (patrimonios) {
        const s: Stats = { total: patrimonios.length, em_uso: 0, estoque: 0, manutencao: 0, baixado: 0, sem_responsavel: 0, valor_total: 0 };
        const typeMap: Record<string, number> = {};
        patrimonios.forEach((p: any) => {
          if (p.status === "em_uso") s.em_uso++;
          if (p.status === "estoque") s.estoque++;
          if (p.status === "manutencao") s.manutencao++;
          if (p.status === "baixado") s.baixado++;
          if (!p.usuario_atual_id) s.sem_responsavel++;
          if (p.valor_compra) s.valor_total += Number(p.valor_compra);
          typeMap[p.tipo] = (typeMap[p.tipo] || 0) + 1;
        });
        setStats(s);
        setByType(Object.entries(typeMap).map(([tipo, count]) => ({ tipo, count })));
      }
      setLoading(false);
    }
    load();
  }, []);

  const goToFiltered = (status: string) => {
    navigate(`/patrimonios?status=${status}`);
  };

  const statCards = [
    { label: "Total", value: stats.total, icon: Monitor, color: "text-primary", filter: "all" },
    { label: "Em Uso", value: stats.em_uso, icon: Users, color: "text-success", filter: "em_uso" },
    { label: "Em Estoque", value: stats.estoque, icon: Box, color: "text-info", filter: "estoque" },
    { label: "Manutenção", value: stats.manutencao, icon: Wrench, color: "text-warning", filter: "manutencao" },
    { label: "Baixados", value: stats.baixado, icon: XCircle, color: "text-destructive", filter: "baixado" },
    { label: "Sem Responsável", value: stats.sem_responsavel, icon: AlertTriangle, color: "text-warning", filter: "sem_responsavel" },
  ];

  const tipoLabels: Record<string, string> = {
    pc: "PC", notebook: "Notebook", monitor: "Monitor", impressora: "Impressora",
    periferico: "Periférico", servidor: "Servidor", rede: "Rede", outro: "Outro",
  };

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Visão geral do patrimônio corporativo</p>
      </div>


      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        {statCards.map((s) => (
          <div
            key={s.label}
            className="stat-card cursor-pointer hover:ring-2 hover:ring-primary/30 transition-all"
            onClick={() => s.filter && goToFiltered(s.filter)}
          >
            <div className="flex items-center justify-between mb-2">
              <s.icon className={`w-5 h-5 ${s.color}`} />
            </div>
            <p className="text-2xl font-bold text-foreground">{loading ? "—" : s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {byType.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Por Tipo de Equipamento</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {byType.map((t) => (
                <div
                  key={t.tipo}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/50 cursor-pointer hover:bg-muted transition-colors"
                  onClick={() => navigate(`/patrimonios?tipo=${t.tipo}`)}
                >
                  <span className="text-sm font-medium">{tipoLabels[t.tipo] || t.tipo}</span>
                  <span className="text-lg font-bold text-primary">{t.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
