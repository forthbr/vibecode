import type { Task } from './types'

type DefaultTask = Omit<Task, 'id' | 'house_id' | 'created_at' | 'is_custom'>

export const DEFAULT_TASKS: DefaultTask[] = [
  // ── Cozinha ──────────────────────────────────────────────
  { name: 'Limpar o fogão',               description: null, default_points: 2, room: 'cozinha' },
  { name: 'Limpar o microondas',          description: null, default_points: 1, room: 'cozinha' },
  { name: 'Limpar a airfryer',            description: null, default_points: 2, room: 'cozinha' },
  { name: 'Limpar a panela de arroz',     description: null, default_points: 1, room: 'cozinha' },
  { name: 'Limpar a geladeira (interno)', description: null, default_points: 3, room: 'cozinha' },
  { name: 'Organizar a geladeira',        description: null, default_points: 2, room: 'cozinha' },
  { name: 'Organizar os itens de louça',  description: null, default_points: 1, room: 'cozinha' },
  { name: 'Lavar a louça – nível 1 (1-2 itens)',  description: 'Poucos itens, limpeza rápida', default_points: 1, room: 'cozinha' },
  { name: 'Lavar a louça – nível 2 (meia louça)', description: 'Quantidade moderada de louça', default_points: 2, room: 'cozinha' },
  { name: 'Lavar a louça – nível 3 (louça cheia)',description: 'Louça cheia, limpeza completa', default_points: 3, room: 'cozinha' },
  // ── Sala ─────────────────────────────────────────────────
  { name: 'Limpar as mesas',              description: null, default_points: 1, room: 'sala' },
  { name: 'Organizar a mesa',             description: null, default_points: 1, room: 'sala' },
  { name: 'Limpar o sofá',                description: null, default_points: 2, room: 'sala' },
  { name: 'Limpar o tapete',              description: null, default_points: 2, room: 'sala' },
  // ── Geral ─────────────────────────────────────────────────
  { name: 'Varrer o chão',                description: null, default_points: 1, room: 'geral' },
  { name: 'Passar pano no chão',          description: null, default_points: 2, room: 'geral' },
  { name: 'Limpar o chão (completa)',     description: 'Varrer + passar pano', default_points: 3, room: 'geral' },
  { name: 'Organizar o espaço',           description: null, default_points: 2, room: 'geral' },
  { name: 'Tirar o lixo',                 description: null, default_points: 1, room: 'geral' },
  { name: 'Limpar as paredes',            description: null, default_points: 3, room: 'geral' },
  { name: 'Limpeza hardcore',             description: 'Mover móveis para limpar embaixo e atrás', default_points: 5, room: 'geral' },
  { name: 'Compras para todos',           description: 'Fazer compras de itens de uso coletivo', default_points: 3, room: 'geral' },
  { name: 'Lista de itens faltando',      description: 'Registrar o que está faltando (comida, produtos)', default_points: 1, room: 'geral' },
  { name: 'Ficar responsável por atendimento', description: 'Receber técnico, entrega, etc.', default_points: 2, room: 'geral' },
  // ── Área de serviço ──────────────────────────────────────
  { name: 'Limpar a máquina de lavar',    description: null, default_points: 3, room: 'área de serviço' },
  { name: 'Limpar o tanquinho',           description: null, default_points: 2, room: 'área de serviço' },
  { name: 'Organizar debaixo do tanquinho', description: null, default_points: 2, room: 'área de serviço' },
  // ── Varanda ───────────────────────────────────────────────
  { name: 'Limpar a varanda',             description: null, default_points: 2, room: 'varanda' },
  { name: 'Limpar o tapete externo',      description: null, default_points: 1, room: 'varanda' },
  { name: 'Limpar a parte externa (1m²)', description: null, default_points: 2, room: 'varanda' },
]
