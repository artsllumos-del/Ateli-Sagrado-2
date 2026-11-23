# Arquitetura & Stack — Ateliê Sagrado ERP

Este projeto opera oficialmente em **Next.js 14 (App Router) + React 18 + Tailwind CSS + shadcn/ui** com **Next.js API Routes + Server Components**.

---

## Stack Implementada

| Camada | Tecnologia | Status |
| :--- | :--- | :--- |
| **Frontend & App Router** | Next.js 14 (`next ^14.2.15`) + React 18 (`^18.3.1`) | Ativo (`src/app/layout.tsx`, `src/app/page.tsx` Server Component, `src/components/ErpClientShell.tsx`, `src/middleware.ts`) |
| **Backend / API** | Next.js API Routes (Route Handlers) | Ativo (`src/app/api/*` cobrindo Auth, Clients, Inventory, Products, Quotes, Orders, Production, Financial, Gateway, Billing, Tenants, Ateliers, OCR, Stripe, Resend e Health) |
| **Estilização & UI** | Tailwind CSS v4 + `shadcn/ui` | Ativo (`components.json`, `src/lib/utils.ts` `cn()`, `cva`, tokens semânticos) |
| **Drag-and-drop** | `@dnd-kit` | Ativo no Kanban de Produção (`ProductionView`) e Widgets (`DashboardView`) |
| **Gráficos** | Recharts | Ativo no Dashboard Financeiro e de Produtos |
| **Banco de Dados + Auth** | Supabase (PostgreSQL + RLS + Auth) | SDK `@supabase/supabase-js` + `@supabase/ssr`, migrations SQL + RLS em `supabase/migrations/`, middleware SSR e `SupabaseAuthRepository` |
| **Pagamento** | Stripe (Checkout + Webhooks) | SDK `stripe`, serviço em `src/lib/stripe/`, rotas `/api/stripe/checkout` e `/api/stripe/webhook` |
| **E-mail Transacional** | Resend | SDK `resend`, templates HTML em `src/lib/email/templates.ts` e rota `/api/email/send` |
| **Linguagem** | TypeScript 5 | Ativo (`typescript ~5.8.2`, plugin oficial `next` em `tsconfig.json`) |
| **Versionamento & Deploy** | Git + GitHub + Vercel + Supabase | `.github/workflows/ci.yml`, `vercel.json` (região `gru1`), `.env.example` |
