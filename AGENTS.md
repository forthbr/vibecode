# Casa Organizada – AGENTS.md

## O que é este projeto
App web para organizar tarefas de espaços comuns de uma casa compartilhada (3–5 moradores).
Sistema de pontos: completar tarefas ganha pontos; quem tem mais pontos pode atribuir tarefas a quem tem menos.

## Stack
- **Framework:** Next.js 16 (App Router) + React 19 + React Compiler
- **Estilo:** Tailwind CSS v4
- **Banco:** Supabase (PostgreSQL)
- **Deploy:** Vercel
- **Runtime:** Bun

## Estrutura
```
src/
  app/           # Rotas (App Router)
    (auth)/      # Login por código de casa
    dashboard/   # Página principal
    admin/       # Gerenciar moradores e tarefas
    api/         # Route handlers
  components/    # Componentes reutilizáveis
  lib/
    supabase/    # Clients (server/browser)
    store/       # Estado global (Zustand)
    types.ts     # Tipos TypeScript do banco
  hooks/         # Custom hooks
```

## Banco de Dados (Supabase)
Preferir sempre as migrations em `supabase/migrations/`.

Ordem recomendada:
1. aplicar as migrations do diretório `supabase/migrations/`
2. usar `supabase/schema.sql` apenas como snapshot de referência

Tabelas principais: `houses`, `residents`, `tasks`, `task_assignments`, `task_assignment_approvals`, `reset_votes`.

## Variáveis de ambiente
Copiar `.env.example` para `.env.local` e preencher:
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

## Comandos
```bash
bun dev        # Servidor de desenvolvimento
bun build      # Build de produção
bun lint       # ESLint
```

## Regras de negócio principais
1. Acesso via código da casa (4–8 chars) + seleção de nome.
2. Completar tarefa → ganha os pontos dela.
3. Atribuir tarefa → precisa ter pontos >= valor da tarefa E mais pontos que o destinatário.
4. Reset de pontos → todos os moradores precisam votar a favor (unanimidade).
5. Admin pode editar pontos padrão das tarefas e adicionar tarefas customizadas.
