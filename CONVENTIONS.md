# Engineering conventions

These are enforced where possible by `eslint.config.js` (`npm run lint`). New and touched code must follow them.

## Structure
- **Feature folders, not piles.** `components/<feature>/` holds that feature's components; shared design pieces live in `components/app/`; `components/ui/` is vendored shadcn (do not hand-edit beyond tokens/variants).
- **One component per file**, named after the file. Helpers used by one component stay next to it; helpers used by several go to `utils/` (pure) or `hooks/` (stateful).
- **Size limits:** a file stays under ~250 lines, a component function under ~120. Past that, split by responsibility (data hook / presentational pieces / dialogs), not arbitrarily.
- **Pages compose, they don't implement.** `pages/*.tsx` wires data to feature components; markup for a section lives in a component.
- **Logic out of JSX.** Data fetching, subscriptions and derived state belong in hooks (`useXxx`) or the context; components receive plain props. Derive with `useMemo`; don't mirror props into state with effects.
- **Firebase access only through `firebase/*Service.ts`.** Components never import `firebase/*` SDK modules directly.
- **Barrels only for small shared folders** (`components/app/index.ts`). No deep re-export chains.

## Styling
- **Design tokens only.** Colours come from the CSS variables in `styles/tokens.css` via Tailwind semantic classes (`bg-card`, `text-muted-foreground`, `bg-tint-green`). No raw palette colours (`bg-blue-500`, `#fff`) in components.
- CSS is split by concern in `src/styles/` (`tokens`, `base`, `utilities`, `effects`). `index.css` only imports them. Prefer Tailwind classes; add a CSS class only for what utilities can't express (keyframes, pseudo-elements), in the right file, with a comment saying why.
- Reuse primitives: `Button`, `Input`, `Sheet`, `IconButton`, `ListRow`, `FundIcon`, `AvatarStack`... before writing new markup.
- Animate only `transform`/`opacity`. No `transition-all`, no infinite decorative JS animations, no `backdrop-blur` on scrolling surfaces.

## Code quality
- TypeScript: no `any` in new code (use `unknown` + narrowing); exported functions have explicit return types when non-obvious.
- No `console.log` in committed code (`console.warn/error` for real failures only). No commented-out code, no dead files/exports - delete them (git remembers).
- Handle every async failure path: user-visible message (`toast`) *and* a recoverable state. Optimistic updates must roll back.
- Money: integer VND via `formatVND`; never format currency inline.
- Accessibility: interactive elements are real `button`/`a`; icon-only controls have `aria-label`; visible focus ring.
- Vietnamese UI copy; keep wording short and consistent ("Thêm", "Huỷ", "Xoá").

## Performance (measured, see `PERFORMANCE_PLAN.md`)
- Lists >50 rows render progressively; never mount hundreds of rows.
- Heavy libraries (recharts, markdown) are `lazy()`-loaded.
- Context values are memoised with stable callbacks; subscribe (`onSnapshot`) instead of polling.
- Any change touching data loading or list rendering: run `perf/` benchmarks and `perf/verify.mjs` before merging.

## Git
- Small, focused commits with an imperative subject (`feat:`, `fix:`, `perf:`, `refactor:`, `chore:`). **No `Co-Authored-By` / AI attribution lines.**
- `npm run build` and `npx tsc --noEmit -p tsconfig.app.json` must pass; CI deploys `main` to production.

## Refactor backlog (files over the size limit)
`context/AppContext.tsx` (split into auth / funds / transactions providers + hooks), `ai/AiTransactionButton.tsx`, `profile/BankAccountButton.tsx`, `transactions/ReturnMoneyButton.tsx`, `funds/EditFundSheet.tsx`, `transactions/CreateTransactionSheet.tsx`, `services/aiService.ts`, `firebase/userService.ts`, `firebase/messagingService.ts`. Burn this list down; never add to it.
