import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import AuthPage from "./pages/AuthPage";
import AppLayout from "./layouts/AppLayout";
import Dashboard from "./pages/Dashboard";
import PatrimoniosPage from "./pages/PatrimoniosPage";
import PatrimonioCadastroPage from "./pages/PatrimonioCadastroPage";
import PatrimonioDetalhePage from "./pages/PatrimonioDetalhePage";
import PatrimonioEditPage from "./pages/PatrimonioEditPage";
import FuncionariosPage from "./pages/FuncionariosPage";
import FuncionarioDetalhePage from "./pages/FuncionarioDetalhePage";
import MovimentacoesPage from "./pages/MovimentacoesPage";
import UpgradesPage from "./pages/UpgradesPage";
import UsuariosPage from "./pages/UsuariosPage";
import ExportarPage from "./pages/ExportarPage";
import RelatoriosPage from "./pages/RelatoriosPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/auth" element={<AuthPage />} />
            <Route element={<AppLayout />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/patrimonios" element={<PatrimoniosPage />} />
              <Route path="/patrimonios/novo" element={<PatrimonioCadastroPage />} />
              <Route path="/patrimonios/:id" element={<PatrimonioDetalhePage />} />
              <Route path="/patrimonios/:id/editar" element={<PatrimonioEditPage />} />
              <Route path="/funcionarios" element={<FuncionariosPage />} />
              <Route path="/funcionarios/:id" element={<FuncionarioDetalhePage />} />
              <Route path="/movimentacoes" element={<MovimentacoesPage />} />
              <Route path="/upgrades" element={<UpgradesPage />} />
              <Route path="/usuarios" element={<UsuariosPage />} />
              <Route path="/exportar" element={<ExportarPage />} />
              <Route path="/relatorios" element={<RelatoriosPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
