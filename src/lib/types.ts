export type Room = 'cozinha' | 'sala' | 'área de serviço' | 'varanda' | 'geral'

export type TaskStatus = 'pending' | 'awaiting_approval' | 'completed' | 'cancelled'

export interface House {
  id: string
  name: string
  code: string
  created_at: string
}

export interface Resident {
  id: string
  house_id: string
  name: string
  points: number
  is_admin: boolean
  created_at: string
}

export interface Task {
  id: string
  house_id: string
  name: string
  description: string | null
  default_points: number
  room: Room | null
  is_custom: boolean
  created_at: string
}

export interface TaskAssignment {
  id: string
  house_id: string
  task_id: string
  assigned_by: string
  assigned_to: string
  points: number
  level: number | null
  status: TaskStatus
  note: string | null
  due_date: string | null
  completed_at: string | null
  created_at: string
  // joins
  task?: Task
  assignedBy?: Resident
  assignedTo?: Resident
  approvals?: TaskAssignmentApproval[]
}

export interface TaskAssignmentApproval {
  id: string
  assignment_id: string
  resident_id: string
  created_at: string
  resident?: Resident
}

export interface ResetVote {
  id: string
  house_id: string
  resident_id: string
  created_at: string
}

// Sessão local (armazenada no localStorage/cookie)
export interface Session {
  house: House
  resident: Resident
}
