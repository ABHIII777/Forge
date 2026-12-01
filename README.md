# Forge — Collaborative Developer Platform

A full-stack project management and team collaboration platform built with the Next.js App Router, React 19, TypeScript, Redux Toolkit, Drizzle ORM, and PostgreSQL.

---

## Features

- **Workspace-Scoped Dashboard (`/dashboard`)**
  - Switch between individual workspaces or view all workspaces at once
  - Create new workspaces and projects directly from the dashboard or navigation rail
  - Real-time KPI counters (`Total Projects`, `Open Issues`, `Pending Reviews`, `Team Online`)
  - Active projects overview table with status pills, progress bars, issue counts, and spotlight preview
  - Task board preview, interactive calendar widget, and featured project card
- **Project Management Dashboard (`/projects`)**
  - Powered by Redux Toolkit (`fetchProjects`, `createProject`, `updateProject`, `deleteProject`)
  - Search across project names, keys, and descriptions; filter by status (`planning`, `active`, `on_hold`, `completed`, `archived`); sort by newest, oldest, name, or progress
  - Real-time status and progress synchronization over WebSockets backed by PostgreSQL
- **Workspace & Project Subpages**
  - **Workspace views (`/workspaces/:workspaceId/...`)**: Overview, Projects, Issues, Discussions, Team, Activity, and Settings
  - **Project views (`/workspaces/:workspaceId/projects/:projectId/...`)**: Overview, interactive drag-and-drop **Kanban Board** (`@dnd-kit/core`), Issues, Discussions, project-scoped Activity, and Settings
- **Global Views & Command Search**
  - Global `/issues`, `/discussions` (including `/discussions/:discussionId`), `/activity`, `/team`, `/profile`, and `/settings`
  - `⌘K` / `Ctrl+K` command palette backed by `/api/search` across projects, issues, discussions, and users

---

## Real-Time WebSocket Sync

`pnpm dev` starts both Next.js (`3000`) and the WebSocket server (`scripts/ws-server.mjs` on `3001`):

- Clients subscribe to their active project IDs via [`features/projects/lib/projectSocket.ts`](features/projects/lib/projectSocket.ts) and [`features/projects/hooks/useProjectRealtime.ts`](features/projects/hooks/useProjectRealtime.ts).
- `PATCH /api/projects/:projectId` pushes persisted database changes to `POST http://localhost:3001/broadcast`, and `scripts/ws-server.mjs` also syncs subscribed rows against PostgreSQL (`DATABASE_URL`) so UI updates always match persisted database state.

| Variable | Default | Description |
|---|---|---|
| `DATABASE_URL` | — | PostgreSQL connection string |
| `NEXT_PUBLIC_PROJECT_WS_URL` | `ws://localhost:3001` | WebSocket endpoint used by the browser client |
| `WS_PORT` | `3001` | Port for `scripts/ws-server.mjs` |

---

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Language**: TypeScript
- **UI**: React 19, Radix UI primitives, Tailwind CSS 4, `@dnd-kit/core`
- **State**: Redux Toolkit 2, React Redux 9
- **Database**: PostgreSQL, Drizzle ORM, Zod validation
- **Real-time**: `ws` WebSocket server synced with PostgreSQL
- **Icons & Fonts**: Lucide React, Plus Jakarta Sans (`--font-sans`), JetBrains Mono (`--font-mono`)

---

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 9+
- PostgreSQL 15+ or Docker

### Setup

```bash
git clone <repository-url>
cd forge
pnpm install
docker compose up -d
```

Create a `.env` file in the project root:

```bash
DATABASE_URL=postgresql://forge:forge_89@localhost:5432/forge
```

Apply the database schema:

```bash
pnpm db:migrate
```

Start the development servers:

```bash
pnpm dev
```

- Web app: [http://localhost:3000](http://localhost:3000)
- WebSocket server: `ws://localhost:3001`

To run the processes separately:

```bash
pnpm dev:web
pnpm dev:ws
```

---

## Available Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start Next.js and the WebSocket server together |
| `pnpm dev:web` | Start only Next.js |
| `pnpm dev:ws` | Start only the WebSocket server |
| `pnpm build` | Build for production |
| `pnpm start` | Start the production server |
| `pnpm lint` | Run ESLint |
| `pnpm db:generate` | Generate Drizzle migrations |
| `pnpm db:migrate` | Apply Drizzle migrations |
| `pnpm db:push` | Push schema directly to PostgreSQL |
| `pnpm db:studio` | Open Drizzle Studio |

---

## Project Structure

```
forge/
├── app/
│   ├── api/                          # REST API route handlers (workspaces, projects, issues, discussions, search, activity, users)
│   ├── dashboard/page.tsx            # Workspace-scoped dashboard
│   ├── projects/page.tsx             # Global Redux project dashboard
│   ├── issues/page.tsx               # Global issues view
│   ├── discussions/                  # Global discussions list & detail
│   ├── activity/page.tsx             # Global activity monitor
│   ├── team/page.tsx                 # Global team directory
│   ├── profile/page.tsx              # User profile
│   ├── settings/page.tsx             # User & appearance settings
│   ├── workspaces/[workspaceId]/     # Workspace overview, projects, issues, discussions, team, activity, settings
│   │   └── projects/[projectId]/     # Project overview, Kanban board, issues, discussions, activity, settings
│   ├── layout.tsx                    # Root layout & fonts
│   ├── providers.tsx                 # Redux provider
│   └── globals.css                   # Design tokens & utility classes
├── components/
│   ├── ui/                           # Radix + Tailwind primitives
│   ├── layout/                       # AppShell, Sidebar, Header
│   ├── navigation/                   # Command search palette (⌘K)
│   └── feedback/                     # Empty, error, and skeleton states
├── features/                         # Domain components, hooks, Redux slices, and helpers
├── hooks/                            # Shared data hooks (useDashboard, useActivity, useAppearance)
├── lib/                              # DB client, store, validators, activity logger, API clients
├── db/schema.ts                      # Drizzle PostgreSQL schema
├── scripts/ws-server.mjs             # PostgreSQL-backed WebSocket server
└── types/index.ts                    # Shared TypeScript interfaces
```

---

## License

MIT
