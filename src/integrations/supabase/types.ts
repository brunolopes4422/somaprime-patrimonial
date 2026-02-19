export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      anexos: {
        Row: {
          arquivo_url: string
          created_at: string
          id: string
          nome_arquivo: string | null
          patrimonio_id: string
          tipo: Database["public"]["Enums"]["tipo_anexo"]
        }
        Insert: {
          arquivo_url: string
          created_at?: string
          id?: string
          nome_arquivo?: string | null
          patrimonio_id: string
          tipo?: Database["public"]["Enums"]["tipo_anexo"]
        }
        Update: {
          arquivo_url?: string
          created_at?: string
          id?: string
          nome_arquivo?: string | null
          patrimonio_id?: string
          tipo?: Database["public"]["Enums"]["tipo_anexo"]
        }
        Relationships: [
          {
            foreignKeyName: "anexos_patrimonio_id_fkey"
            columns: ["patrimonio_id"]
            isOneToOne: false
            referencedRelation: "patrimonios"
            referencedColumns: ["id"]
          },
        ]
      }
      anexos_funcionarios: {
        Row: {
          arquivo_url: string
          created_at: string
          funcionario_id: string
          id: string
          nome_arquivo: string | null
          tipo: Database["public"]["Enums"]["tipo_anexo"]
        }
        Insert: {
          arquivo_url: string
          created_at?: string
          funcionario_id: string
          id?: string
          nome_arquivo?: string | null
          tipo?: Database["public"]["Enums"]["tipo_anexo"]
        }
        Update: {
          arquivo_url?: string
          created_at?: string
          funcionario_id?: string
          id?: string
          nome_arquivo?: string | null
          tipo?: Database["public"]["Enums"]["tipo_anexo"]
        }
        Relationships: [
          {
            foreignKeyName: "anexos_funcionarios_funcionario_id_fkey"
            columns: ["funcionario_id"]
            isOneToOne: false
            referencedRelation: "funcionarios"
            referencedColumns: ["id"]
          },
        ]
      }
      componentes_upgrade: {
        Row: {
          capacidade: string | null
          created_at: string
          data_instalacao: string | null
          descricao: string | null
          id: string
          observacao: string | null
          patrimonio_id: string
          tipo_componente: Database["public"]["Enums"]["tipo_componente"]
          valor: number | null
        }
        Insert: {
          capacidade?: string | null
          created_at?: string
          data_instalacao?: string | null
          descricao?: string | null
          id?: string
          observacao?: string | null
          patrimonio_id: string
          tipo_componente: Database["public"]["Enums"]["tipo_componente"]
          valor?: number | null
        }
        Update: {
          capacidade?: string | null
          created_at?: string
          data_instalacao?: string | null
          descricao?: string | null
          id?: string
          observacao?: string | null
          patrimonio_id?: string
          tipo_componente?: Database["public"]["Enums"]["tipo_componente"]
          valor?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "componentes_upgrade_patrimonio_id_fkey"
            columns: ["patrimonio_id"]
            isOneToOne: false
            referencedRelation: "patrimonios"
            referencedColumns: ["id"]
          },
        ]
      }
      funcionarios: {
        Row: {
          ativo: boolean
          cargo: string | null
          created_at: string
          email: string | null
          id: string
          nome: string
          setor: string | null
        }
        Insert: {
          ativo?: boolean
          cargo?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome: string
          setor?: string | null
        }
        Update: {
          ativo?: boolean
          cargo?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nome?: string
          setor?: string | null
        }
        Relationships: []
      }
      movimentacoes_patrimonio: {
        Row: {
          config_antes: Json | null
          config_depois: Json | null
          created_at: string
          criado_por_auth_id: string | null
          descricao_evento: string | null
          id: string
          patrimonio_id: string
          tipo_movimentacao: Database["public"]["Enums"]["tipo_movimentacao"]
          usuario_destino_id: string | null
          usuario_origem_id: string | null
        }
        Insert: {
          config_antes?: Json | null
          config_depois?: Json | null
          created_at?: string
          criado_por_auth_id?: string | null
          descricao_evento?: string | null
          id?: string
          patrimonio_id: string
          tipo_movimentacao: Database["public"]["Enums"]["tipo_movimentacao"]
          usuario_destino_id?: string | null
          usuario_origem_id?: string | null
        }
        Update: {
          config_antes?: Json | null
          config_depois?: Json | null
          created_at?: string
          criado_por_auth_id?: string | null
          descricao_evento?: string | null
          id?: string
          patrimonio_id?: string
          tipo_movimentacao?: Database["public"]["Enums"]["tipo_movimentacao"]
          usuario_destino_id?: string | null
          usuario_origem_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "movimentacoes_patrimonio_patrimonio_id_fkey"
            columns: ["patrimonio_id"]
            isOneToOne: false
            referencedRelation: "patrimonios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_patrimonio_usuario_destino_id_fkey"
            columns: ["usuario_destino_id"]
            isOneToOne: false
            referencedRelation: "funcionarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimentacoes_patrimonio_usuario_origem_id_fkey"
            columns: ["usuario_origem_id"]
            isOneToOne: false
            referencedRelation: "funcionarios"
            referencedColumns: ["id"]
          },
        ]
      }
      patrimonios: {
        Row: {
          armazenamento: string | null
          codigo_patrimonial: string
          cpu: string | null
          created_at: string
          data_compra: string | null
          descricao: string | null
          fornecedor: string | null
          foto_url: string | null
          id: string
          local_atual: string | null
          marca: string | null
          modelo: string | null
          nf_url: string | null
          numero_serie: string | null
          observacoes: string | null
          qr_code_url: string | null
          qr_code_valor: string | null
          ram: string | null
          sistema_operacional: string | null
          status: Database["public"]["Enums"]["status_patrimonio"]
          termo_url: string | null
          tipo: Database["public"]["Enums"]["tipo_patrimonio"]
          updated_at: string
          usuario_atual_id: string | null
          valor_compra: number | null
        }
        Insert: {
          armazenamento?: string | null
          codigo_patrimonial: string
          cpu?: string | null
          created_at?: string
          data_compra?: string | null
          descricao?: string | null
          fornecedor?: string | null
          foto_url?: string | null
          id?: string
          local_atual?: string | null
          marca?: string | null
          modelo?: string | null
          nf_url?: string | null
          numero_serie?: string | null
          observacoes?: string | null
          qr_code_url?: string | null
          qr_code_valor?: string | null
          ram?: string | null
          sistema_operacional?: string | null
          status?: Database["public"]["Enums"]["status_patrimonio"]
          termo_url?: string | null
          tipo?: Database["public"]["Enums"]["tipo_patrimonio"]
          updated_at?: string
          usuario_atual_id?: string | null
          valor_compra?: number | null
        }
        Update: {
          armazenamento?: string | null
          codigo_patrimonial?: string
          cpu?: string | null
          created_at?: string
          data_compra?: string | null
          descricao?: string | null
          fornecedor?: string | null
          foto_url?: string | null
          id?: string
          local_atual?: string | null
          marca?: string | null
          modelo?: string | null
          nf_url?: string | null
          numero_serie?: string | null
          observacoes?: string | null
          qr_code_url?: string | null
          qr_code_valor?: string | null
          ram?: string | null
          sistema_operacional?: string | null
          status?: Database["public"]["Enums"]["status_patrimonio"]
          termo_url?: string | null
          tipo?: Database["public"]["Enums"]["tipo_patrimonio"]
          updated_at?: string
          usuario_atual_id?: string | null
          valor_compra?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "patrimonios_usuario_atual_id_fkey"
            columns: ["usuario_atual_id"]
            isOneToOne: false
            referencedRelation: "funcionarios"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
          nome: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          nome?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          nome?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "gestor" | "consulta"
      status_patrimonio: "estoque" | "em_uso" | "manutencao" | "baixado"
      tipo_anexo: "nota_fiscal" | "foto" | "termo" | "outro"
      tipo_componente:
        | "ram"
        | "ssd"
        | "hd"
        | "gpu"
        | "fonte"
        | "placa_mae"
        | "outro"
      tipo_movimentacao:
        | "cadastro"
        | "entrega"
        | "transferencia"
        | "devolucao"
        | "upgrade"
        | "manutencao"
        | "baixa"
        | "edicao_config"
      tipo_patrimonio:
        | "pc"
        | "notebook"
        | "monitor"
        | "impressora"
        | "periferico"
        | "servidor"
        | "rede"
        | "outro"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "gestor", "consulta"],
      status_patrimonio: ["estoque", "em_uso", "manutencao", "baixado"],
      tipo_anexo: ["nota_fiscal", "foto", "termo", "outro"],
      tipo_componente: [
        "ram",
        "ssd",
        "hd",
        "gpu",
        "fonte",
        "placa_mae",
        "outro",
      ],
      tipo_movimentacao: [
        "cadastro",
        "entrega",
        "transferencia",
        "devolucao",
        "upgrade",
        "manutencao",
        "baixa",
        "edicao_config",
      ],
      tipo_patrimonio: [
        "pc",
        "notebook",
        "monitor",
        "impressora",
        "periferico",
        "servidor",
        "rede",
        "outro",
      ],
    },
  },
} as const
