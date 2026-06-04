# Astro with TanStack

Open-source demo and starter template for building modern admin interfaces with Astro, Svelte, and TanStack — **without React**.

This project is both a working demo app and a template-style reference implementation. It shows how Astro can provide the app shell and API routes, while Svelte handles interactive UI islands. TanStack Query is used for server-state cache behavior, and TanStack Table Core powers the issue table inside a Svelte component. No React dependency is involved at any layer of the stack.

You can treat this repository in two ways:

- **Demo:** inspect a working Astro + Svelte + TanStack admin app.
- **Template:** fork it and replace the demo domain with your own data model.

The demo domain is a small project-management dashboard with customers, projects, issues, local demo mutations, and JSON-backed API routes.

## Features

- Admin shell with collapsible sidebar and top navigation
- Global search across customers, projects and issues
- User menu with demo actions
- Dashboard, customers, projects, issues and reports views
- Customer, project and issue detail panels
- Delete/hide actions for demo entities
- Issue table with search, filters, sorting, grouping and pagination
- Local issue creation stored in the browser cache
- Reset action for local demo changes
- Dynamic Astro API routes over JSON seed data
- Repository layer as a swap point for a real database
- Focused repository tests with Vitest

## Stack

- Astro 6
- Astro Node adapter for dynamic API routes
- Svelte 5
- Tailwind CSS 4
- TanStack Query for Svelte
- TanStack Table Core inside Svelte components
- Zod for API query validation
- clsx for reusable UI class variants
- Local JSON seed data
- Browser-local demo cache
- Server-side filtering, sorting and pagination over JSON seed data

## Why Astro + TanStack?

Astro is used as the application shell, routing layer and API surface. Svelte is used only where interactivity is useful. TanStack provides framework-independent data and table primitives without bringing React into the project.

This is intentionally not a React template. The interactive UI is Svelte, and the table logic uses TanStack Table Core directly.

## Why Table Core?

The current `@tanstack/svelte-table` package still declares old Svelte peer dependencies and imports Svelte internals that break with Svelte 5 SSR builds. This demo uses `@tanstack/table-core` directly inside a Svelte component so the table logic stays TanStack-powered without React and without relying on an incompatible adapter.

## Dynamic API Routes

The app uses the Astro Node adapter and `output: "server"` because the issue endpoint supports real query parameters:

```text
/api/issues.json?page=2&pageSize=10&status=open&type=bug&priority=high&sort=updatedAt:desc
```

The JSON files are still the seed data, but filtering, sorting and pagination happen through the repository layer.

## Local Demo Cache

The JSON files in `src/data` are the seed data. Demo users can add issues in the UI; those additions are stored only in `localStorage` under `projectdesk.localIssues`.

Seed issues can also be hidden through the delete action. Those hidden IDs are stored locally under `projectdesk.deletedIssueIds`. Use the reset button in the issues panel to clear local additions and hidden seed issues.

## Using It As A Template

This repo is designed so the reusable parts are separate from the demo domain.

Keep:

- `src/layouts/AppLayout.astro`
- `src/components/app/AdminApp.svelte`
- `src/components/app/QueryProvider.svelte`
- `src/styles/app.css`
- the API route + repository pattern
- Zod validation for API inputs
- clsx-based class composition for reusable UI variants
- the local cache pattern, if your app needs offline-ish demo behavior

Replace:

- `src/data/*.json`
- `src/lib/types.ts`
- `src/server/repositories/*`
- `src/pages/api/*`
- domain-specific components such as `src/components/issues/IssueTable.svelte`

Recommended first steps for a new project:

1. Rename the package in `package.json`.
2. Replace customers/projects/issues with your own domain types.
3. Keep API responses shaped as `{ data, meta }` for list endpoints.
4. Keep table state outside the table renderer so filters, sort and pagination can drive API queries.
5. Remove demo copy and local-cache behavior if the app gets a real backend.

## Commands

```bash
pnpm install
pnpm dev
pnpm test
pnpm check
pnpm build
pnpm preview
```

## Project Shape

```text
src/components/app/
  AdminApp.svelte
  QueryProvider.svelte

src/components/issues/
  IssueTable.svelte

src/lib/
  types.ts

src/pages/api/
  customers.json.ts
  issues.json.ts
  projects.json.ts

src/server/repositories/
  customerRepository.ts
  issueRepository.ts
  projectRepository.ts

src/data/
  customers.json
  projects.json
  issues.json
```

## Validation

```bash
pnpm test
pnpm check
pnpm build
pnpm audit --prod
```

## Goal

This repository is a public demo/reference project and a practical starter template. It is not production project-management software, but it is meant to be easy to inspect, fork, and adapt for Astro + Svelte + TanStack admin interfaces.
