# Forge — Collaborative Developer Platform

A full-stack collaboration platform for software teams, built with the Next.js App Router. Forge includes workspaces, projects, issue tracking, discussions, activity feeds, and a project management dashboard.

## Project Dashboard

The `/projects` route is a complete, responsive project management dashboard:

- **Project list** — name, key, status, progress, creation date, and last-updated time
- **Create, edit, and delete** projects through accessible dialogs with validation
- **Search** across project names, keys, and descriptions
- **Status filters** with live counts and **sorting** by newest, oldest, name, or progress
- **Summary stats** for total, active, completed, and average progress
- **Real-time status updates** over WebSockets, with simulated updates when no socket server is available
- **Mobile-first layout** with a collapsible sidebar drawer and responsive card grid

### State management

Redux Toolkit owns the project dashboard state:

| File | Responsibility |
|------|----------------|
| `lib/store/index.ts` | Store configuration |
| `lib/store/hooks.ts` | Typed `useAppDispatch` and `useAppSelector` hooks |
| `app/providers.tsx` | Redux provider mounted in the root layout |
| `features/projects/store/projectsSlice.ts` | Project entities, filters, stats, thunks, and real-time reducers |
| `features/projects/hooks/useProjectRealtime.ts` | Socket lifecycle and Redux dispatching |
| `features/projects/lib/projectSocket.ts` | WebSocket client with automatic simulation fallback |

The slice contains async thunks for `fetchProjects`, `createProject`, `updateProject`, and `deleteProject`. Selectors derive the filtered list and dashboard statistics.

### Simulated real-time updates

`pnpm dev` starts both Next.js and a small WebSocket server (`scripts/ws-server.mjs`) on port `3001`. Clients subscribe with the current project list, and the server broadcasts status/progress changes every few seconds.

If the WebSocket server cannot be reached, the client falls back to an in-browser simulation that follows the same event shape. Live changes update Redux immediately and are intentionally ephemeral; persisted changes continue to go through the REST API and PostgreSQL.

Environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_PROJECT_WS_URL` | `ws://localhost:3001` | WebSocket endpoint used by the client |
| `WS_PORT` | `3001` | Port used by the local WebSocket server |

### Project API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/projects` | List projects, optionally filtered by `workspaceId` |
| `POST` | `/api/projects` | Create a project |
| `PATCH` | `/api/projects/:projectId` | Update name, key, description, status, or progress |
| `DELETE` | `/api/projects/:projectId` | Delete a project |

All write requests are validated with Zod schemas in `lib/validators.ts`, and updates are recorded in the activity feed.

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Language**: TypeScript
- **UI**: React 19, Radix UI primitives, Tailwind CSS 4
- **State**: Redux Toolkit 2, React Redux 9
- **Data**: PostgreSQL 17, Drizzle ORM
- **Real-time**: `ws` WebSocket server with a browser simulation fallback
- **Icons**: Lucide React
- **Fonts**: Space Grotesk (sans), JetBrains Mono (mono)

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 9+
- PostgreSQL 15+ or Docker

### Installation

```bash
git clone <repository-url>
cd forge
pnpm install
docker compose up -d
```

Create a `.env` file with your database connection:

```bash
DATABASE_URL=postgresql://forge:forge_89@localhost:5432/forge
```

Apply the database schema:

```bash
pnpm db:migrate
```

Optionally seed or connect a user and workspace before creating projects.

### Development

```bash
pnpm dev
```

This starts:

- Next.js at [http://localhost:3000](http://localhost:3000)
- Project status WebSocket server at `ws://localhost:3001`

Open [http://localhost:3000/projects](http://localhost:3000/projects) for the dashboard.

To run the processes separately:

```bash
pnpm dev:web
pnpm dev:ws
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start Next.js and the WebSocket server together |
| `pnpm dev:web` | Start only Next.js |
| `pnpm dev:ws` | Start only the project WebSocket server |
| `pnpm build` | Build for production |
| `pnpm start` | Start the production server |
| `pnpm lint` | Run ESLint |
| `pnpm db:generate` | Generate Drizzle migrations |
| `pnpm db:migrate` | Apply Drizzle migrations |
| `pnpm db:push` | Push the schema directly to the database |
| `pnpm db:studio` | Open Drizzle Studio |

## Project Structure

```
forge/
├── app/
│   ├── api/                          # Route handlers
│   │   ├── projects/                 # Project list, create, update, delete
│   │   ├── issues/                   # Issue endpoints
│   │   ├── discussion/               # Discussion endpoints
│   │   └── workspaces/               # Workspace endpoints
│   ├── projects/page.tsx             # Project management dashboard
│   ├── dashboard/page.tsx            # Workspace overview
│   ├── layout.tsx                    # Root layout
│   ├── providers.tsx                 # Redux provider
│   └── globals.css                   # Design tokens and utilities
├── components/
│   ├── ui/                           # Radix + Tailwind primitives
│   ├── layout/                       # AppShell, Sidebar, Header
│   ├── navigation/                   # Command palette
│   └── feedback/                     # Empty, error, and loading states
├── features/
│   ├── projects/
│   │   ├── components/               # ProjectCard, dialogs
│   │   ├── hooks/                    # Real-time hook
│   │   ├── lib/                      # Status metadata, socket client
│   │   ├── store/                    # Redux slice and selectors
│   │   └── types.ts                  # Feature types
│   ├── issues/
│   └── discussions/
├── lib/
│   ├── store/                        # Redux store and typed hooks
│   ├── api/                          # Dashboard and activity clients
│   ├── activity.ts                   # Activity logging
│   └── validators.ts                 # Zod schemas
├── db/
│   └── schema.ts                     # Drizzle schema
├── scripts/
│   └── ws-server.mjs                 # Local simulated WebSocket server
└── types/
    └── index.ts                      # Shared domain types
```

## Data Model

Core Drizzle tables in `db/schema.ts`:

- `user`, `session`
- `workspace`, `workspace_member`
- `project`, `project_member`
- `issue`, `issue_label`, `label`
- `discussion`, `discussion_reply`, `comment`
- `activity`, `file`

Project statuses are `planning`, `active`, `on_hold`, `completed`, and `archived`.

## Styling

The interface uses CSS variables defined in `app/globals.css`:

- Semantic colors for backgrounds, borders, text, and statuses
- Amber accent with teal secondary accents
- Hard-edged borders and offset shadows
- Reusable utilities such as `input-base`, `card-base`, `badge-*`, and `btn-*`
- Responsive breakpoints for mobile, tablet, and desktop

## Deployment

Build and deploy the Next.js app with your preferred host:

```bash
pnpm build
pnpm start
```

The WebSocket server is a standalone development simulation. For production real-time updates, point `NEXT_PUBLIC_PROJECT_WS_URL` at a managed WebSocket service or deploy `scripts/ws-server.mjs` separately.

## License

MIT
