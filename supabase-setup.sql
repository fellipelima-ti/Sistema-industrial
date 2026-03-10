-- Execute este script no Supabase: SQL Editor > New Query
-- Copie e cole todo o conteúdo, depois clique em Run

-- Tabela de relatórios
CREATE TABLE IF NOT EXISTS relatorios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  data DATE NOT NULL,
  operadores JSONB NOT NULL DEFAULT '[]',
  materiais JSONB NOT NULL DEFAULT '[]',
  valores JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Índice para buscar o último relatório
CREATE INDEX IF NOT EXISTS idx_relatorios_created_at ON relatorios(created_at DESC);

-- Função para atualizar updated_at automaticamente
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger
DROP TRIGGER IF EXISTS trigger_relatorios_updated_at ON relatorios;
CREATE TRIGGER trigger_relatorios_updated_at
  BEFORE UPDATE ON relatorios
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at();

-- Liberar acesso para o cliente (anon key)
-- Necessário para o app funcionar sem autenticação Supabase
ALTER TABLE relatorios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permitir leitura e escrita para todos"
  ON relatorios FOR ALL
  USING (true)
  WITH CHECK (true);
