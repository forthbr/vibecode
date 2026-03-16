'use server'

import { createAdminClient } from '@/lib/supabase/admin'
import { DEFAULT_TASKS } from '@/lib/default-tasks'
import type { House, Resident, Task, TaskAssignment } from '@/lib/types'
import {
  clearAllHouseCookies,
  getHouseAccessCookie,
  getHouseSessionCookie,
  setHouseAccessCookie,
  setHouseSessionCookie,
} from '@/lib/house-session'
import { revalidatePath } from 'next/cache'

function normalizeCode(code: string) {
  return code.trim().toUpperCase()
}

async function requireHouseAccess() {
  const access = await getHouseAccessCookie()
  if (!access) throw new Error('Acesso da casa expirado. Entre novamente com o código da casa.')
  return access
}

async function requireResidentSession() {
  const session = await getHouseSessionCookie()
  if (!session) throw new Error('Sessão do morador expirada. Entre novamente.')
  return session
}

async function requireAuthorizedResident() {
  const sb = createAdminClient()
  const access = await requireHouseAccess()
  const session = await requireResidentSession()

  if (access.houseId !== session.houseId) {
    throw new Error('Sessão inválida.')
  }

  const { data: resident, error } = await sb
    .from('residents')
    .select()
    .eq('id', session.residentId)
    .eq('house_id', access.houseId)
    .single()

  if (error || !resident) {
    throw new Error('Morador inválido para esta casa.')
  }

  return { sb, access, resident }
}

export async function logoutHouseSession() {
  await clearAllHouseCookies()
}

// ─── Casa ────────────────────────────────────────────────────────────────────

export async function createHouse(name: string, code: string): Promise<House> {
  const sb = createAdminClient()
  const normalizedCode = normalizeCode(code)

  const { data: existingHouse } = await sb
    .from('houses')
    .select()
    .eq('code', normalizedCode)
    .maybeSingle()

  if (existingHouse) {
    throw new Error(`Já existe uma casa com o código ${normalizedCode}. Escolha outro código.`)
  }

  const { data, error } = await sb
    .from('houses')
    .insert({ name: name.trim(), code: normalizedCode })
    .select()
    .single()
  if (error) throw new Error(error.message)

  // Inserir tarefas padrão
  await sb.from('tasks').insert(
    DEFAULT_TASKS.map((t) => ({ ...t, house_id: data.id, is_custom: false }))
  )

  await setHouseAccessCookie({ houseId: data.id, code: data.code })
  return data
}

export async function getHouseByCode(code: string): Promise<House | null> {
  const sb = createAdminClient()
  const normalizedCode = normalizeCode(code)

  const { data, error } = await sb
    .from('houses')
    .select()
    .eq('code', normalizedCode)
    .maybeSingle()

  if (error) {
    throw new Error(`Erro ao buscar casa ${normalizedCode}: ${error.message}`)
  }

  return data
}

export async function beginHouseAccess(code: string): Promise<House | null> {
  const house = await getHouseByCode(code)
  if (!house) return null

  await setHouseAccessCookie({ houseId: house.id, code: house.code })
  return house
}

// ─── Moradores ───────────────────────────────────────────────────────────────

export async function getResidents(houseId: string): Promise<Resident[]> {
  const sb = createAdminClient()
  const access = await requireHouseAccess()
  if (access.houseId !== houseId) throw new Error('Acesso negado para esta casa.')
  const { data, error } = await sb
    .from('residents')
    .select()
    .eq('house_id', houseId)
    .order('points', { ascending: false })
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function createResident(
  houseId: string,
  name: string,
  isAdmin = false
): Promise<Resident> {
  const sb = createAdminClient()
  const access = await requireHouseAccess()
  if (access.houseId !== houseId) throw new Error('Acesso negado para esta casa.')
  const { data, error } = await sb
    .from('residents')
    .insert({ house_id: houseId, name, is_admin: isAdmin })
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

export async function enterHouseResident(houseId: string, residentId: string): Promise<Resident> {
  const sb = createAdminClient()
  const access = await requireHouseAccess()

  if (access.houseId !== houseId) throw new Error('Acesso negado para esta casa.')

  const { data: resident, error } = await sb
    .from('residents')
    .select()
    .eq('id', residentId)
    .eq('house_id', houseId)
    .single()

  if (error || !resident) throw new Error('Morador não encontrado nesta casa.')

  await setHouseSessionCookie({ houseId, residentId })
  return resident
}

export async function getCurrentSession() {
  const sb = createAdminClient()
  const access = await getHouseAccessCookie()
  const session = await getHouseSessionCookie()

  if (!access || !session || access.houseId !== session.houseId) return null

  const [{ data: house }, { data: resident }] = await Promise.all([
    sb.from('houses').select().eq('id', access.houseId).single(),
    sb.from('residents').select().eq('id', session.residentId).eq('house_id', access.houseId).single(),
  ])

  if (!house || !resident) return null

  return { house, resident }
}

// ─── Tarefas ─────────────────────────────────────────────────────────────────

export async function getTasks(houseId: string): Promise<Task[]> {
  const sb = createAdminClient()
  const access = await requireHouseAccess()
  if (access.houseId !== houseId) throw new Error('Acesso negado para esta casa.')
  const { data, error } = await sb
    .from('tasks')
    .select()
    .eq('house_id', houseId)
    .order('room')
    .order('default_points')
  if (error) throw new Error(error.message)
  return data ?? []
}

export async function updateTaskPoints(
  taskId: string,
  points: number
): Promise<void> {
  const { sb, access, resident } = await requireAuthorizedResident()
  if (!resident.is_admin) throw new Error('Apenas admin pode editar pontuação.')

  const { data: task } = await sb
    .from('tasks')
    .select('house_id')
    .eq('id', taskId)
    .single()

  if (!task || task.house_id !== access.houseId) {
    throw new Error('Acesso negado para editar esta tarefa.')
  }

  const { error } = await sb
    .from('tasks')
    .update({ default_points: points })
    .eq('id', taskId)
  if (error) throw new Error(error.message)
  revalidatePath('/', 'layout')
}

export async function createCustomTask(
  houseId: string,
  name: string,
  points: number,
  room: string | null
): Promise<Task> {
  const { sb, access, resident } = await requireAuthorizedResident()
  if (!resident.is_admin) throw new Error('Apenas admin pode criar tarefa customizada.')
  if (access.houseId !== houseId) throw new Error('Acesso negado para esta casa.')
  const { data, error } = await sb
    .from('tasks')
    .insert({ house_id: houseId, name, default_points: points, room, is_custom: true })
    .select()
    .single()
  if (error) throw new Error(error.message)
  return data
}

// ─── Atribuições ─────────────────────────────────────────────────────────────

export async function getAssignments(houseId: string): Promise<TaskAssignment[]> {
  const sb = createAdminClient()
  const access = await requireHouseAccess()
  if (access.houseId !== houseId) throw new Error('Acesso negado para esta casa.')
  const { data, error } = await sb
    .from('task_assignments')
    .select(`*, task:tasks(*), assignedBy:residents!assigned_by(*), assignedTo:residents!assigned_to(*), approvals:task_assignment_approvals(*, resident:residents(*))`)
    .eq('house_id', houseId)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data ?? []) as TaskAssignment[]
}

export async function assignTask(params: {
  houseId: string
  taskId: string
  assignedBy: string
  assignedTo: string
  points: number
  level?: number
  note?: string
  dueDate?: string
}): Promise<void> {
  const { sb, access, resident } = await requireAuthorizedResident()
  if (access.houseId !== params.houseId) throw new Error('Acesso negado para esta casa.')
  if (resident.id !== params.assignedBy) throw new Error('Sessão inválida para atribuição.')

  // Verificar saldo do atribuidor
  const { data: assigner } = await sb
    .from('residents')
    .select('points')
    .eq('id', params.assignedBy)
    .single()
  if (!assigner || assigner.points < params.points)
    throw new Error('Pontos insuficientes para atribuir esta tarefa.')

  // Verificar que o atribuidor tem mais pontos que o destinatário
  const { data: assignee } = await sb
    .from('residents')
    .select('points')
    .eq('id', params.assignedTo)
    .single()
  if (!assignee || assigner.points <= assignee.points)
    throw new Error('Você só pode atribuir tarefas para quem tem menos pontos que você.')

  const { data: task } = await sb
    .from('tasks')
    .select('house_id')
    .eq('id', params.taskId)
    .single()

  if (!task || task.house_id !== params.houseId) {
    throw new Error('Tarefa inválida para esta casa.')
  }

  const { data: targetResident } = await sb
    .from('residents')
    .select('house_id')
    .eq('id', params.assignedTo)
    .single()

  if (!targetResident || targetResident.house_id !== params.houseId) {
    throw new Error('Morador de destino inválido para esta casa.')
  }

  // Inserir atribuição e descontar pontos do atribuidor
  const { error: insertErr } = await sb.from('task_assignments').insert({
    house_id:    params.houseId,
    task_id:     params.taskId,
    assigned_by: params.assignedBy,
    assigned_to: params.assignedTo,
    points:      params.points,
    level:       params.level ?? null,
    note:        params.note ?? null,
    due_date:    params.dueDate ?? null,
  })
  if (insertErr) throw new Error(insertErr.message)

  const { error: updateErr } = await sb
    .from('residents')
    .update({ points: assigner.points - params.points })
    .eq('id', params.assignedBy)
  if (updateErr) throw new Error(updateErr.message)

  revalidatePath('/', 'layout')
}

export async function claimTask(params: {
  houseId: string
  taskId: string
  residentId: string
  points: number
  level?: number
  note?: string
}): Promise<void> {
  const { sb, access, resident } = await requireAuthorizedResident()
  if (access.houseId !== params.houseId) throw new Error('Acesso negado para esta casa.')
  if (resident.id !== params.residentId) throw new Error('Sessão inválida para pegar tarefa.')

  const { data: existing } = await sb
    .from('task_assignments')
    .select('id')
    .eq('house_id', params.houseId)
    .eq('task_id', params.taskId)
    .eq('assigned_to', params.residentId)
    .eq('status', 'pending')
    .limit(1)

  if ((existing ?? []).length > 0) {
    throw new Error('Você já pegou essa tarefa e ela ainda está pendente.')
  }

  const { data: task } = await sb
    .from('tasks')
    .select('house_id')
    .eq('id', params.taskId)
    .single()

  if (!task || task.house_id !== params.houseId) {
    throw new Error('Tarefa inválida para esta casa.')
  }

  const { error } = await sb.from('task_assignments').insert({
    house_id: params.houseId,
    task_id: params.taskId,
    assigned_by: params.residentId,
    assigned_to: params.residentId,
    points: params.points,
    level: params.level ?? null,
    note: params.note ?? null,
  })

  if (error) throw new Error(error.message)

  revalidatePath('/', 'layout')
}

export async function completeTask(assignmentId: string, residentId: string): Promise<void> {
  const { sb, resident } = await requireAuthorizedResident()
  if (resident.id !== residentId) throw new Error('Sessão inválida para concluir tarefa.')

  const { data: assignment } = await sb
    .from('task_assignments')
    .select('points, assigned_to, assigned_by, house_id, status')
    .eq('id', assignmentId)
    .single()

  if (!assignment) throw new Error('Atribuição não encontrada.')
  if (assignment.house_id !== resident.house_id) throw new Error('Acesso negado para esta atribuição.')
  if (assignment.status !== 'pending') throw new Error('Esta tarefa já foi concluída ou cancelada.')
  if (assignment.assigned_to !== residentId) throw new Error('Apenas o responsável pode concluir a tarefa.')

  const selfClaimed = assignment.assigned_by === residentId

  if (selfClaimed) {
    const { error: updAssignment } = await sb
      .from('task_assignments')
      .update({ status: 'awaiting_approval', completed_at: new Date().toISOString() })
      .eq('id', assignmentId)
    if (updAssignment) throw new Error(updAssignment.message)
  } else {
    const { error: updAssignment } = await sb
      .from('task_assignments')
      .update({ status: 'completed', completed_at: new Date().toISOString() })
      .eq('id', assignmentId)
    if (updAssignment) throw new Error(updAssignment.message)

    const { data: resident } = await sb
      .from('residents')
      .select('points')
      .eq('id', residentId)
      .single()
    if (!resident) throw new Error('Morador não encontrado.')

    const { error: updResident } = await sb
      .from('residents')
      .update({ points: resident.points + assignment.points })
      .eq('id', residentId)
    if (updResident) throw new Error(updResident.message)
  }

  revalidatePath('/', 'layout')
}

export async function approveTaskCompletion(assignmentId: string, residentId: string): Promise<void> {
  const { sb, resident } = await requireAuthorizedResident()
  if (resident.id !== residentId) throw new Error('Sessão inválida para aprovar tarefa.')

  const { data: assignment } = await sb
    .from('task_assignments')
    .select('id, house_id, assigned_to, points, status')
    .eq('id', assignmentId)
    .single()

  if (!assignment) throw new Error('Atribuição não encontrada.')
  if (assignment.house_id !== resident.house_id) throw new Error('Acesso negado para esta atribuição.')
  if (assignment.status !== 'awaiting_approval') throw new Error('Esta tarefa não está aguardando aprovação.')
  if (assignment.assigned_to === residentId) throw new Error('Quem concluiu não pode aprovar a própria tarefa.')

  const { error: insertError } = await sb
    .from('task_assignment_approvals')
    .insert({ assignment_id: assignmentId, resident_id: residentId })

  if (insertError && !insertError.message.toLowerCase().includes('duplicate')) {
    throw new Error(insertError.message)
  }

  const [{ count: approvalCount }, { count: residentCount }] = await Promise.all([
    sb.from('task_assignment_approvals').select('*', { count: 'exact', head: true }).eq('assignment_id', assignmentId),
    sb.from('residents').select('*', { count: 'exact', head: true }).eq('house_id', assignment.house_id),
  ])

  const otherResidents = Math.max((residentCount ?? 0) - 1, 0)
  const neededApprovals = Math.max(Math.ceil(otherResidents / 2), 1)

  if ((approvalCount ?? 0) >= neededApprovals) {
    const { data: resident } = await sb
      .from('residents')
      .select('points')
      .eq('id', assignment.assigned_to)
      .single()

    if (!resident) throw new Error('Morador não encontrado.')

    await sb
      .from('residents')
      .update({ points: resident.points + assignment.points })
      .eq('id', assignment.assigned_to)

    await sb
      .from('task_assignments')
      .update({ status: 'completed' })
      .eq('id', assignmentId)
  }

  revalidatePath('/', 'layout')
}

export async function cancelAssignment(assignmentId: string, residentId: string): Promise<void> {
  const { sb, resident } = await requireAuthorizedResident()
  if (resident.id !== residentId) throw new Error('Sessão inválida para cancelar tarefa.')

  const { data: assignment } = await sb
    .from('task_assignments')
    .select('points, assigned_by, assigned_to, house_id, status')
    .eq('id', assignmentId)
    .single()

  if (!assignment) throw new Error('Atribuição não encontrada.')
  if (assignment.house_id !== resident.house_id) throw new Error('Acesso negado para esta atribuição.')
  if (assignment.status !== 'pending') throw new Error('Só é possível cancelar tarefas pendentes.')
  if (assignment.assigned_by !== residentId) throw new Error('Apenas quem atribuiu pode cancelar.')

  await sb
    .from('task_assignments')
    .update({ status: 'cancelled' })
    .eq('id', assignmentId)

  // Devolver pontos ao atribuidor
  const { data: assigner } = await sb
    .from('residents')
    .select('points')
    .eq('id', residentId)
    .single()
  if (assigner && assignment.assigned_by === residentId && assignment.assigned_to !== residentId) {
    await sb
      .from('residents')
      .update({ points: assigner.points + assignment.points })
      .eq('id', residentId)
  }

  revalidatePath('/', 'layout')
}

// ─── Reset de pontos ──────────────────────────────────────────────────────────

export async function voteReset(houseId: string, residentId: string): Promise<void> {
  const { sb, access, resident } = await requireAuthorizedResident()
  if (access.houseId !== houseId) throw new Error('Acesso negado para esta casa.')
  if (resident.id !== residentId) throw new Error('Sessão inválida para votar reset.')
  const { error } = await sb
    .from('reset_votes')
    .upsert({ house_id: houseId, resident_id: residentId }, { onConflict: 'house_id,resident_id' })
  if (error) throw new Error(error.message)

  // Verificar unanimidade
  const [{ count: voteCount }, { count: residentCount }] = await Promise.all([
    sb.from('reset_votes').select('*', { count: 'exact', head: true }).eq('house_id', houseId),
    sb.from('residents').select('*', { count: 'exact', head: true }).eq('house_id', houseId),
  ])

  if (voteCount === residentCount && (residentCount ?? 0) > 0) {
    // Unanimidade: zerar pontos e limpar votos
    await sb.from('residents').update({ points: 0 }).eq('house_id', houseId)
    await sb.from('reset_votes').delete().eq('house_id', houseId)
  }

  revalidatePath('/', 'layout')
}

export async function getResetVotes(houseId: string): Promise<string[]> {
  const sb = createAdminClient()
  const access = await requireHouseAccess()
  if (access.houseId !== houseId) throw new Error('Acesso negado para esta casa.')
  const { data } = await sb
    .from('reset_votes')
    .select('resident_id')
    .eq('house_id', houseId)
  return (data ?? []).map((v) => v.resident_id)
}

export async function getResetVoteDetails(houseId: string) {
  const sb = createAdminClient()
  const access = await requireHouseAccess()
  if (access.houseId !== houseId) throw new Error('Acesso negado para esta casa.')
  const { data, error } = await sb
    .from('reset_votes')
    .select('id, created_at, resident:residents(*)')
    .eq('house_id', houseId)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data ?? []
}
