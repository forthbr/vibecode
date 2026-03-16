# Casa Organizada

App web para organizar tarefas e pontuação de uma casa compartilhada.

## Stack

- `Next.js 16`
- `React 19`
- `Tailwind CSS v4`
- `Supabase`
- `Vercel`
- `Bun`

## Rodando localmente

```bash
bun dev
```

Abra `http://localhost:3000`.

## Variáveis de ambiente

Crie `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SECRET_KEY=
HOUSE_SESSION_SECRET=
```

`SUPABASE_SECRET_KEY` e `HOUSE_SESSION_SECRET` são apenas server-side. Nunca exponha no frontend.

## Banco de dados

O projeto usa migrations versionadas em `supabase/migrations/`.

### Opção 1: pelo SQL Editor do Supabase

Execute as migrations em ordem:

1. `supabase/migrations/20260316120000_initial_schema.sql`
2. `supabase/migrations/20260316121000_task_approval_workflow.sql`

O arquivo `supabase/schema.sql` existe como snapshot completo do schema atual.

### Opção 2: com Supabase CLI

```bash
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push
```

## Regras principais

- completar tarefa atribuída por outra pessoa adiciona pontos direto
- pegar uma tarefa para si mesmo não adiciona pontos imediatamente
- ao concluir uma tarefa pega por você, ela entra em aprovação
- a maioria dos outros moradores precisa aprovar para os pontos entrarem
- quem tem mais pontos pode atribuir tarefa para quem tem menos, gastando os próprios pontos
- reset de pontos exige unanimidade

## Deploy

No Vercel:

- importe o repositório
- configure as env vars
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SECRET_KEY`
  - `HOUSE_SESSION_SECRET`
- faça o deploy
