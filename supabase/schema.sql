-- ============================================================
-- Casa Organizada – Schema Supabase
-- Rodar no SQL Editor do projeto Supabase
-- ============================================================

-- Extensão para UUIDs
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- Casas
-- ============================================================
CREATE TABLE IF NOT EXISTS houses (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  code       TEXT NOT NULL UNIQUE CHECK (char_length(code) BETWEEN 4 AND 8),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- Moradores
-- ============================================================
CREATE TABLE IF NOT EXISTS residents (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id   UUID NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  points     INTEGER NOT NULL DEFAULT 0,
  is_admin   BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (house_id, name)
);

-- ============================================================
-- Tarefas (catálogo da casa)
-- ============================================================
CREATE TABLE IF NOT EXISTS tasks (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id       UUID NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  description    TEXT,
  default_points INTEGER NOT NULL CHECK (default_points > 0),
  room           TEXT,          -- cozinha, sala, área de serviço, varanda, geral
  is_custom      BOOLEAN NOT NULL DEFAULT false,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- Atribuições de tarefas
-- ============================================================
CREATE TABLE IF NOT EXISTS task_assignments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id      UUID NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  task_id       UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  assigned_by   UUID NOT NULL REFERENCES residents(id) ON DELETE CASCADE,
  assigned_to   UUID NOT NULL REFERENCES residents(id) ON DELETE CASCADE,
  points        INTEGER NOT NULL CHECK (points > 0),
  level         INTEGER,        -- para tarefas com níveis (louça: 1/2/3)
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','awaiting_approval','completed','cancelled')),
  note          TEXT,
  due_date      TIMESTAMPTZ,
  completed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS task_assignment_approvals (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES task_assignments(id) ON DELETE CASCADE,
  resident_id   UUID NOT NULL REFERENCES residents(id) ON DELETE CASCADE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (assignment_id, resident_id)
);

-- ============================================================
-- Votos de reset de pontos (unanimidade)
-- ============================================================
CREATE TABLE IF NOT EXISTS reset_votes (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  house_id    UUID NOT NULL REFERENCES houses(id) ON DELETE CASCADE,
  resident_id UUID NOT NULL REFERENCES residents(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (house_id, resident_id)   -- cada morador vota uma vez por ciclo
);

-- ============================================================
-- RLS (Row Level Security) – habilitar todas as tabelas
-- ============================================================
ALTER TABLE houses           ENABLE ROW LEVEL SECURITY;
ALTER TABLE residents        ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks            ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_assignment_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE reset_votes      ENABLE ROW LEVEL SECURITY;

-- Políticas abertas (acesso via anon key controlado pelo app com house_id)
-- Em produção você pode restringir mais com JWT claims.

CREATE POLICY "houses_select"  ON houses           FOR SELECT USING (true);
CREATE POLICY "houses_insert"  ON houses           FOR INSERT WITH CHECK (true);

CREATE POLICY "residents_all"  ON residents        FOR ALL USING (true);
CREATE POLICY "tasks_all"      ON tasks            FOR ALL USING (true);
CREATE POLICY "assignments_all"ON task_assignments FOR ALL USING (true);
CREATE POLICY "assignment_approvals_all" ON task_assignment_approvals FOR ALL USING (true);
CREATE POLICY "votes_all"      ON reset_votes      FOR ALL USING (true);

-- ============================================================
-- Tarefas padrão – inseridas ao criar a casa (via app)
-- Não inseridas aqui pois dependem do house_id gerado
-- Ver: src/lib/default-tasks.ts
-- ============================================================
