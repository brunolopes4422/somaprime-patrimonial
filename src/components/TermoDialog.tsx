import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import jsPDF from "jspdf";
import { supabase } from "@/integrations/supabase/client";
import { Download } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patrimonio: any;
}

export function TermoDialog({ open, onOpenChange, patrimonio }: Props) {
  const [assinatura, setAssinatura] = useState("");
  const [generating, setGenerating] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [useDrawn, setUseDrawn] = useState(false);

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setIsDrawing(true);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = "touches" in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = "touches" in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = "touches" in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = "touches" in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1a1a1a";
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => setIsDrawing(false);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const generatePDF = async () => {
    setGenerating(true);
    try {
      const doc = new jsPDF();
      const p = patrimonio;
      const now = new Date().toLocaleString("pt-BR");

      doc.setFontSize(16);
      doc.text("TERMO DE RESPONSABILIDADE", 105, 25, { align: "center" });
      doc.setFontSize(10);
      doc.text("PATRIMÔNIO CORPORATIVO", 105, 32, { align: "center" });

      doc.setFontSize(9);
      doc.text(`Data de Emissão: ${now}`, 15, 45);

      doc.setFontSize(11);
      doc.text("DADOS DO FUNCIONÁRIO", 15, 58);
      doc.setFontSize(9);
      doc.text(`Nome: ${p.funcionarios?.nome || "N/A"}`, 15, 66);
      doc.text(`Cargo: ${p.funcionarios?.cargo || "N/A"}`, 15, 72);
      doc.text(`Setor: ${p.funcionarios?.setor || "N/A"}`, 15, 78);

      doc.setFontSize(11);
      doc.text("DADOS DO PATRIMÔNIO", 15, 92);
      doc.setFontSize(9);
      doc.text(`Código: ${p.codigo_patrimonial}`, 15, 100);
      doc.text(`Tipo: ${p.tipo}`, 15, 106);
      doc.text(`Descrição: ${p.descricao || "N/A"}`, 15, 112);
      doc.text(`Marca/Modelo: ${p.marca || ""} ${p.modelo || ""}`, 15, 118);
      doc.text(`Nº Série: ${p.numero_serie || "N/A"}`, 15, 124);

      if (p.cpu || p.ram || p.armazenamento) {
        doc.setFontSize(11);
        doc.text("CONFIGURAÇÃO", 15, 138);
        doc.setFontSize(9);
        doc.text(`CPU: ${p.cpu || "N/A"} | RAM: ${p.ram || "N/A"} | Armazenamento: ${p.armazenamento || "N/A"}`, 15, 146);
        doc.text(`Sistema: ${p.sistema_operacional || "N/A"}`, 15, 152);
      }

      doc.setFontSize(9);
      const disclaimerY = 170;
      const disclaimer = "Declaro ter recebido o equipamento descrito acima em perfeitas condições de uso e me responsabilizo pela sua guarda, conservação e utilização adequada, comprometendo-me a devolvê-lo nas mesmas condições quando solicitado.";
      const lines = doc.splitTextToSize(disclaimer, 180);
      doc.text(lines, 15, disclaimerY);

      const sigY = disclaimerY + lines.length * 5 + 25;
      doc.line(15, sigY, 100, sigY);

      if (useDrawn && canvasRef.current) {
        const imgData = canvasRef.current.toDataURL("image/png");
        doc.addImage(imgData, "PNG", 15, sigY - 25, 85, 25);
      } else if (assinatura) {
        doc.setFontSize(12);
        doc.text(assinatura, 57, sigY - 5, { align: "center" });
      }

      doc.setFontSize(9);
      doc.text(p.funcionarios?.nome || "Responsável", 57, sigY + 6, { align: "center" });
      doc.text(`Data: ${new Date().toLocaleDateString("pt-BR")}`, 57, sigY + 12, { align: "center" });

      // Save PDF
      const pdfBlob = doc.output("blob");
      const fileName = `termo_${p.codigo_patrimonial}_${Date.now()}.pdf`;

      const { error: uploadError } = await supabase.storage
        .from("termos")
        .upload(fileName, pdfBlob, { contentType: "application/pdf" });

      if (uploadError) {
        toast.error("Erro ao salvar: " + uploadError.message);
        setGenerating(false);
        return;
      }

      const { data: urlData } = supabase.storage.from("termos").getPublicUrl(fileName);

      await supabase.from("patrimonios").update({ termo_url: urlData.publicUrl }).eq("id", p.id);
      await supabase.from("anexos").insert({
        patrimonio_id: p.id,
        tipo: "termo" as any,
        arquivo_url: urlData.publicUrl,
        nome_arquivo: fileName,
      });

      doc.save(fileName);
      toast.success("Termo gerado e salvo com sucesso!");
      onOpenChange(false);
    } catch (err: any) {
      toast.error("Erro ao gerar PDF: " + err.message);
    }
    setGenerating(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Gerar Termo de Responsabilidade</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Patrimônio: <strong>{patrimonio.codigo_patrimonial}</strong> — Responsável: <strong>{patrimonio.funcionarios?.nome || "N/A"}</strong>
          </p>

          <div className="space-y-2">
            <Label>Assinatura digitada</Label>
            <Input value={assinatura} onChange={(e) => { setAssinatura(e.target.value); setUseDrawn(false); }} placeholder="Digite o nome completo" />
          </div>

          <div className="space-y-2">
            <Label>Ou desenhe a assinatura</Label>
            <canvas
              ref={canvasRef}
              width={400}
              height={100}
              className="border border-border rounded-lg w-full cursor-crosshair bg-card touch-none"
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={endDraw}
              onMouseLeave={endDraw}
              onTouchStart={startDraw}
              onTouchMove={draw}
              onTouchEnd={endDraw}
              onClick={() => setUseDrawn(true)}
            />
            <Button variant="ghost" size="sm" onClick={clearCanvas}>Limpar</Button>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button onClick={generatePDF} disabled={generating}>
              <Download className="w-4 h-4 mr-1" /> {generating ? "Gerando..." : "Gerar PDF"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
