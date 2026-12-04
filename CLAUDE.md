# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Security warning — read first

This repo was hit by a supply-chain attack (commit `61f00db`, "update base api"). It added a VS Code `tasks.json` set to `runOn: folderOpen` that ran `node ./public/fonts/fa-solid-700.otf`, plus an obfuscated `api.js`. Both payloads were JavaScript disguised as font files. It also made `dev`/`build` run `node api.js`, put an `eval`-of-remote-code loader in `vite.config.ts`, hid a second copy of the payload in `src/app/management/assistance/public/fonts/`, and removed `.env*` from `.gitignore`. All of this has since been removed. The payload is still in git history.

- Never run any file under a `fonts/` directory with `node` (or anything else), and never re-add `.vscode/tasks.json` with `runOn: folderOpen`.
- Treat new binary or "font" files, `postinstall`/`prepare` scripts, and edits to `vite.config.ts` or `.vscode/` as suspicious. Check the file contents before trusting them.

## Commands

Use Yarn (`yarn.lock` is committed and `package-lock.json` is gitignored).

- `yarn dev`: Vite dev server
- `yarn build`: `tsc -b && vite build`. TypeScript errors fail the build. `tsconfig.app.json` is strict and sets `noUnusedLocals`/`noUnusedParameters`, so an unused import breaks the build.
- `yarn lint`: `eslint .`. There is currently no ESLint config file in the repo, so this won't work until one is added.
- `yarn preview`: serve the built `dist/`

There is no test framework. Use `yarn build` to check type correctness.

Deployed on Vercel (`vercel.json` rewrites every path to `/` so client-side routing works).

## Architecture

React 19 + Vite + TypeScript admin dashboard for the Dr. Dina platform. Tailwind v4 (configured in `src/index.css` through `@tailwindcss/vite`; there is no tailwind config file). The UI uses shadcn/ui, "new-york" style (`components.json`). `@/` maps to `src/`.

**Routing** (`src/router/routes.tsx`): one `createBrowserRouter`. Page components live in `src/app/<area>/...` and are imported with `React.lazy`. Everything under `/` is wrapped in `ProtectedRoute` (redirects to `/auth/login` when there is no `accessToken` in Redux) plus `MainLayout` (sidebar and header from `src/components/common`). `/auth/*` uses `AuthLayout`. `src/App.tsx` is leftover Vite boilerplate and is never used. The entry point is `src/main.tsx`.

**Data layer** (`src/redux`):
- `feature/baseApi.ts` holds a single RTK Query `createApi` with `endpoints: () => ({})`. The base URL is hardcoded there (`https://api.educology.app/api/v1`). `.env` is not used.
- Each domain (`auth`, `course`, `user`, `faq`, `settings`, `notification`, `dashboard`) has a file in `feature/<domain>/` that calls `baseApi.injectEndpoints(...)` and exports the generated hooks. To add an endpoint, use the same pattern: `providesTags`/`invalidatesTags` with constants from `redux/tagTypes.ts` (add new tag names there; `tagTypesList` is derived from it).
- List queries use `buildQueryParams(query)` from `src/lib/utils.ts` to turn a filter object into query params.
- Auth: `authSlice` stores `accessToken`/`refreshToken` and mirrors them to `localStorage` itself (redux-persist is installed but not used). `baseQueryWithReauth` decodes the JWT. If the token is expired, within 30s of expiring, or the server returns a 401, it POSTs `/auth/refresh-token`, dispatches `SetUser`, and retries. If the refresh fails it dispatches `Logout`.
- The backend wraps responses as `{ success, message, statusCode, data }`. Paginated lists use `data: { meta: { page, limit, total, totalPage }, result: T[] }`.

**List-page pattern** (for example `src/app/settings/faq/Faq.tsx`): a page calls `useSmartFetchHook<Params, T>(useXxxQuery)` from `src/hooks/useSmartFetchHook.ts`. The hook keeps filter and page state, debounces the filter (400ms) before calling the query, and returns `{ data, meta, filter, setFilter, setPage, isLoading, isError }`. The page renders `PageLayout`, `PageHeader`, a domain filter component, and `DataTable` (`src/components/ui/custom/data-table.tsx`, TanStack Table, with `meta` and `onPageChange` driving pagination). Column definitions and row-action cells live in `src/components/<area>/<domain>/*-columns.tsx` / `*-action*.tsx`.

**Components**:
- `src/components/ui/`: shadcn primitives. Prefer adding new ones with the shadcn CLI over writing them by hand.
- `src/components/ui/custom/`: project-wide building blocks (`data-table`, `modal-wrapper`, `confirmation-modal`, `page-header`, `tiptap-editor`). The Tiptap editor is used for the About, Privacy, and Terms content pages.
- Forms use react-hook-form + zod (schemas in `src/schemas/`). Shared types live in `src/types/*.type.ts`. Toasts use `sonner`.
