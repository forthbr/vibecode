ALTER TABLE task_assignments DROP CONSTRAINT IF EXISTS task_assignments_status_check;

ALTER TABLE task_assignments
ADD CONSTRAINT task_assignments_status_check
CHECK (status IN ('pending','awaiting_approval','completed','cancelled'));

CREATE TABLE IF NOT EXISTS task_assignment_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES task_assignments(id) ON DELETE CASCADE,
  resident_id UUID NOT NULL REFERENCES residents(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (assignment_id, resident_id)
);

ALTER TABLE task_assignment_approvals ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'task_assignment_approvals'
      AND policyname = 'assignment_approvals_all'
  ) THEN
    CREATE POLICY "assignment_approvals_all"
      ON task_assignment_approvals
      FOR ALL
      USING (true);
  END IF;
END $$;
