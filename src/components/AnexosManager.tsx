import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Paperclip, Upload, Trash2, FileText, Image, File, ExternalLink } from "lucide-react";

interface Anexo {
  id: string;
  tipo: string;
  arquivo_url: string;
  nome_arquivo: string | null;
  created_at: string;
}

interface AnexosManagerProps {
  entityId: string;
  entityType: "patrimonio" | "funcionario";
}

const tipoAnexoLabels: Record<string, string> = {
  nota_fiscal: "Nota Fiscal",
  foto: "Foto",
  termo: "Termo",
  outro: "Outro",
};

const bucketMap: Record<string, string> = {
  nota_fiscal: "nf",
  foto: "fotos",
  termo: "termos",
  outro: "anexos",
};

function getFileIcon(name: string | null) {
  if (!name) return <File className="w-4 h-4" />;
  const ext = name.split(".").pop()?.toLowerCase();
  if (["jpg", "jpeg", "png", "gif", "webp", "bmp", "svg"].includes(ext || "")) return <Image className="w-4 h-4 text-info" />;
  if (["pdf"].includes(ext || "")) return <FileText className="w-4 h-4 text-destructive" />;
  return <File className="w-4 h-4 text-muted-foreground" />;
}

export function AnexosManager({ entityId, entityType }: AnexosManagerProps) {
  const { canWrite } = useAuth();
  const [anexos, setAnexos] = useState<Anexo[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [tipoAnexo, setTipoAnexo] = useState<string>("outro");

  const tableName = entityType === "patrimonio" ? "anexos" : "anexos_funcionarios";
  const fkColumn = entityType === "patrimonio" ? "patrimonio_id" : "funcionario_id";

  const loadAnexos = async () => {
    let data: any[] | null = null;
    if (entityType === "patrimonio") {
      const res = await supabase.from("anexos").select("*").eq("patrimonio_id", entityId).order("created_at", { ascending: false });
      data = res.data;
    } else {
      const res = await supabase.from("anexos_funcionarios").select("*").eq("funcionario_id", entityId).order("created_at", { ascending: false });
      data = res.data;
    }
    setAnexos((data as Anexo[]) || []);
    setLoading(false);
  };

  useEffect(() => { loadAnexos(); }, [entityId]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      toast.error("Arquivo muito grande (máx 20MB)");
      return;
    }

    setUploading(true);
    const bucket = bucketMap[tipoAnexo] || "anexos";
    const filePath = `${entityType}/${entityId}/${Date.now()}_${file.name}`;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file);

    if (uploadError) {
      toast.error("Erro no upload: " + uploadError.message);
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(filePath);
    // For private buckets, use signed URL
    const { data: signedData } = await supabase.storage.from(bucket).createSignedUrl(filePath, 60 * 60 * 24 * 365);
    const fileUrl = signedData?.signedUrl || urlData.publicUrl;

    let dbError: any = null;
    if (entityType === "patrimonio") {
      const res = await supabase.from("anexos").insert({
        patrimonio_id: entityId, tipo: tipoAnexo as any, arquivo_url: fileUrl, nome_arquivo: file.name,
      });
      dbError = res.error;
    } else {
      const res = await supabase.from("anexos_funcionarios").insert({
        funcionario_id: entityId, tipo: tipoAnexo as any, arquivo_url: fileUrl, nome_arquivo: file.name,
      });
      dbError = res.error;
    }
    if (dbError) {
      toast.error("Erro ao salvar anexo: " + dbError.message);
    } else {
      toast.success("Anexo adicionado!");
      loadAnexos();
    }
    setUploading(false);
    e.target.value = "";
  };

  const handleDelete = async (anexo: Anexo) => {
    if (!confirm(`Remover o anexo "${anexo.nome_arquivo || "arquivo"}"?`)) return;
    let error: any = null;
    if (entityType === "patrimonio") {
      const res = await supabase.from("anexos").delete().eq("id", anexo.id);
      error = res.error;
    } else {
      const res = await supabase.from("anexos_funcionarios").delete().eq("id", anexo.id);
      error = res.error;
    }
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Anexo removido");
      loadAnexos();
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Paperclip className="w-4 h-4" /> Anexos
          <Badge variant="secondary" className="ml-auto text-xs">{anexos.length}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {canWrite && (
          <div className="flex flex-col sm:flex-row gap-3 p-3 rounded-lg border border-dashed border-border bg-muted/30">
            <Select value={tipoAnexo} onValueChange={setTipoAnexo}>
              <SelectTrigger className="w-full sm:w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(tipoAnexoLabels).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <div className="flex-1">
              <Label htmlFor={`file-upload-${entityId}`} className="cursor-pointer">
                <div className="flex items-center gap-2 px-3 py-2 rounded-md border border-input bg-background hover:bg-accent/50 transition-colors text-sm">
                  <Upload className="w-4 h-4 text-muted-foreground" />
                  <span className="text-muted-foreground">
                    {uploading ? "Enviando..." : "Selecionar arquivo (imagem, PDF, etc.)"}
                  </span>
                </div>
              </Label>
              <Input
                id={`file-upload-${entityId}`}
                type="file"
                className="hidden"
                accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                onChange={handleUpload}
                disabled={uploading}
              />
            </div>
          </div>
        )}

        {loading ? (
          <p className="text-sm text-muted-foreground text-center py-4">Carregando anexos...</p>
        ) : anexos.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">Nenhum anexo adicionado</p>
        ) : (
          <div className="space-y-2">
            {anexos.map((a) => (
              <div key={a.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border/50 group">
                {getFileIcon(a.nome_arquivo)}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{a.nome_arquivo || "Sem nome"}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline" className="text-[10px] py-0">
                      {tipoAnexoLabels[a.tipo] || a.tipo}
                    </Badge>
                    <span>{new Date(a.created_at).toLocaleDateString("pt-BR")}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                    <a href={a.arquivo_url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </Button>
                  {canWrite && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleDelete(a)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
