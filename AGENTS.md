<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Study rules (progress, streak, countdown, session rewards) are pure functions in `src/lib/study.ts`, tested in `src/test/study.test.ts`. Why: components stay thin and the rules stay testable.
- Student data and the focus timer live in `StudyProvider` (`src/components/study-provider.tsx`), mounted in `__root.tsx`. Why: the timer must keep running across pages.
- Data persists in browser localStorage (user's choice, no backend) and is read in `useEffect` after hydration; pages render `PageSkeleton` until `ready`. Why: avoids SSR hydration mismatches.
- UI is Arabic, `dir="rtl"`; use logical utilities (`text-start`, `ms-`/`me-`). Header and bottom nav live in `src/components/app-shell.tsx`.
- Offline support is `vite-plugin-pwa` (generateSW) in `vite.config.ts`; the worker is registered only by `src/lib/pwa.ts`, which refuses dev, iframes and Lovable preview hosts. Why: a worker in previews serves stale pages.
- Shared files work offline through `src/lib/materials.ts`: the last list is kept in localStorage and files in the `subject-files` cache, matched ignoring the signed-link token. Why: signed links change on every load and POST requests cannot be cached by the worker.
