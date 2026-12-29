# Performance & Feel Plan — Để Tui Trả

Goal: make the app feel instant, sharp and smooth on a mid-range phone (the primary device: PWA, iOS/Android).
Approach: **incremental rewrite of the client layers, keep the Firebase backend, data model and features.** A from-scratch rewrite would cost weeks and re-introduce the auth/PWA bugs recently fixed (see last 5 commits). Every phase below ships independently and is measurable.

## 0. Diagnosis (what the code shows today)

| # | Finding | Evidence | Effect |
|---|---------|----------|--------|
| D1 | **Fund Details chunk is ~809 KB**, vendor chunk 836 KB, CSS 114 KB (`dist/assets`) | recharts + react-markdown + remark-gfm pulled into the route chunk; `manualChunks` returns `null`; `target: es2015` | Slow first open of a fund, slow parse on phones |
| D2 | **One giant context** (`AppContext`, 742 lines, ~25 values) with a **new `value={{…}}` object every render** and non-memoized functions (`getUserById`, `calculateBalances`, `login`, …) | `AppContext.tsx` provider | Every state change (even `isLoading`) re-renders every `useApp()` consumer: whole app |
| D3 | **`isLoading` is global and toggled by `loadUsers`/`loadUserFunds`/`findUserByEmail`** → Dashboard swaps to `DashboardSkeleton` whenever any load runs | `Dashboard.tsx` `if (!hasInitiallyLoaded \|\| isLoading \|\| usersLoadingForFunds)` | Flicker: content → skeleton → content. The "weird animation" |
| D4 | **Unstable callbacks cause effect loops**: `loadUsers` depends on `users`, `loadUserFunds` depends on `funds`; effects depend on them and re-run after they change | `AppContext.tsx`, `Dashboard.tsx`, `FundDetails.tsx` (effect on `[selectedFund, transactions, loadUsers]`) | Repeated fetches, extra renders, skeleton flashes |
| D5 | **Fetch-on-mount waterfalls, no cache**: funds → users → transactions → users again, all hand-rolled with `useState`. TanStack Query is installed but **unused** | `queryClient` exists in `App.tsx`; data flows via context | No dedupe, no stale-while-revalidate, no optimistic updates; every navigation refetches |
| D6 | **Notification polling every 15 s does a full scan**: query all funds, then `getDocs` **all notifications of every fund**, sequentially (`for … await`), then `updateDoc` per item | `FCMInitializer.tsx`, `messagingService.ts:getUserNotifications` | Battery/network drain, jank on a timer, Firestore read cost growing with history. A realtime listener (`subscribeToUserNotifications`) already exists but is not the primary path |
| D7 | **Animation overload with framer-motion**: ~15 files; `layout` prop on every `TransactionRow` (layout measure on each list change), nested `AnimatePresence` ×3 in `TransactionList`, staggered spring entrances on Dashboard (0.2 s delay + 0.1 s stagger + `y:20`), `layoutId="lamp"` nav, opacity fade with delay on `<main>` for **every** route | `TransactionRow.tsx:79-88`, `TransactionList.tsx`, `Dashboard.tsx`, `AppLayout.tsx` | Entrance delays make the app feel slow even when data is ready; layout animations stutter on long lists |
| D8 | **`transition-all duration-300` + `backdrop-blur` + `animate-*` utilities** across ~45 files incl. every shadcn primitive | grep | `transition-all` animates layout properties; blur is expensive on mobile GPUs |
| D9 | **No list virtualization**, rows not memoized, `useEffect` that only derives state (`splitSumError`) | `TransactionRow.tsx:53` | Large funds render hundreds of animated rows at once |
| D10 | **Heavy, unused dependencies**: ~28 Radix packages (many unused shadcn files: menubar, navigation-menu, carousel, resizable, input-otp, context-menu…), `react-icons`, `react-day-picker`, `embla`, `cmdk`, `react-resizable-panels`, `vaul`; both Toaster **and** Sonner mounted; `lovable-tagger` | `package.json`, `App.tsx` | Bundle and CSS size, extra providers |
| D11 | **Service worker / PWA**: `skipWaiting` + `clientsClaim` + `autoUpdate` (page can reload mid-use), `devOptions.enabled: true`, two SWs (`public/sw.js` + Workbox), no precache strategy for API | `vite.config.ts` | Surprise reloads, dev-time SW confusion |
| D12 | **Noise**: `console.log` in hot paths, no Firestore offline persistence configured, `sessionStorage` user cache cleared on tab close | various | Minor CPU; cold start always re-fetches |

**Not yet measured** (do this first, Phase 0): no Lighthouse/React Profiler numbers were taken; the above is from reading code and build output. Priorities below assume D2–D7 dominate perceived slowness, which Phase 0 should confirm.

## Phase 0 — Baseline (½ day)
- Record on a throttled device profile (Chrome: 4× CPU slowdown, Fast 3G) **and** a real phone: LCP, INP, TBT, JS transferred, time-to-first-fund-card, time-to-fund-details-content.
- React Profiler trace for: open Dashboard, open a fund, add a transaction, switch tabs.
- `STATS=1 vite build` → visualizer report. Save numbers in `docs/perf-baseline.md`.
- Targets: first content ≤ 1.2 s warm / ≤ 2.5 s cold on 4G; route change ≤ 100 ms to first paint; INP < 100 ms; initial JS ≤ 200 KB gz; Fund route ≤ 150 KB gz; list scroll at 60 fps with 500 rows.

## Phase 1 — Stop the bleeding: perceived speed (1–2 days, biggest win/effort)
1. **Kill entrance delays.** Remove `delay`/`staggerChildren`/`y` springs from Dashboard and `AppLayout` (`<motion.main>` fade). Content renders instantly; at most a 120 ms opacity on route swap.
2. **No more skeleton flicker.** Skeleton only when there is *no data yet* (`!data && isFetching`). Never replace rendered content with a skeleton on refetch (D3).
3. **Remove `layout` from `TransactionRow`**, flatten the three nested `AnimatePresence` in `TransactionList`; expand/collapse becomes a CSS `grid-template-rows` transition.
4. **Replace `transition-all`** with specific properties (`transition-colors`, `transition-transform`, `transition-opacity`) globally; cap durations at 150–200 ms; drop `backdrop-blur` on mobile.
5. **Memoize the context value** and handlers (`useMemo`/`useCallback`) as a stopgap until Phase 2.
6. **Delete the 15 s polling** in `FCMInitializer`; use the existing `onSnapshot` listener scoped to unread items (D6). Remove `console.log` in hot paths.
7. Mount only one toaster (Sonner).

Exit criteria: no visible flash/skeleton on Dashboard re-entry; no timer-driven network traffic when idle.

## Phase 2 — Data layer rewrite (3–5 days)
Replace the god-context with **TanStack Query + Firestore realtime**, split by concern:
- `AuthProvider` (user only, tiny, stable value) — keep `useApp` as a thin compat facade during migration so screens move one at a time.
- Query hooks with stable keys: `useFunds(uid)`, `useFund(id)`, `useTransactions(fundId)`, `useUsers(ids)`, `useNotes(fundId)`. `staleTime` generous; `placeholderData: keepPreviousData`; users cached globally, batched via `where(documentId(),'in',…)` (chunks of 30) — one request instead of N `getDoc`s.
- **Realtime where it matters**: `onSnapshot` for the open fund's transactions feeding `queryClient.setQueryData`, so balances update live with no refetch.
- **Optimistic mutations** for create/delete transaction (UI updates at tap; roll back on error). This is the single biggest "feels instant" change.
- **Offline persistence**: `initializeFirestore({ localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })`; cold start renders from IndexedDB, then reconciles. Replace the `sessionStorage` user hack with this.
- **Derived data via `useMemo`/selectors**, not effects: balances (`calculateBalances`), split-sum validation, filtered lists. Compute balances once per transactions change, not per render per member.
- Remove the `[users]`/`[funds]` dependency loops (D4) — gone by construction.
- Prefetch on intent: `onPointerEnter`/`onTouchStart` of a `FundCard` prefetches `useFund` + transactions.

## Phase 3 — Bundle & startup (2–3 days)
- Lazy-load **recharts** (`FundCharts`) behind a visible tab/intersection, **react-markdown + remark-gfm** only in `NoteViewer`/`Chatbot`, `AiTransactionButton` and `Chatbot` on first open, `BankAccountButton`/QR on demand. Target: Fund route ≪ 809 KB. Evaluate replacing recharts with a ~5 KB hand-rolled SVG bar/line chart (the charts here are simple daily-spend/summary).
- Delete unused shadcn components and their Radix deps; drop `react-icons` (use lucide only), `lovable-tagger`, `react-resizable-panels`, `embla`, `input-otp`, `cmdk` if unused. Re-run `npm ls`/depcheck.
- Vite: `build.target: 'es2020'` (smaller, faster), real `manualChunks` (react, firebase, router, radix, charts), drop deprecated `splitVendorChunkPlugin`; lazy-import `firebase/analytics`; `modulepreload` for the critical route; `index.html` inline critical CSS/app shell so first paint is immediate.
- Tailwind: confirm `content` globs are tight; CSS 114 KB should fall below ~30 KB gz.
- Fonts: system font stack is already used — keep it (no webfont cost).
- Replace `DashboardSkeleton` full-page swap with an app shell (navbar + nav render immediately; only the content area has skeletons).

## Phase 4 — Lists, rendering, interaction polish (2–3 days)
- `TransactionList`: group by day once (`useMemo`), render with **windowing** (`@tanstack/react-virtual`) or `content-visibility: auto` + `contain-intrinsic-size`; `React.memo` rows with stable props.
- Forms (`CreateTransactionSheet`, `useTransactionForm` 289 lines, `SplitSection`): make inputs uncontrolled or isolate state per field so typing an amount doesn't re-render the member split list; `useDeferredValue`/`startTransition` for split recalculation; debounce AI calls.
- Replace the heavy shadcn Sheet/Dialog open animation (zoom + slide + fade) with a single transform+opacity transition; use `vaul` drawer only where the bottom-sheet gesture is really needed.
- Animation policy (written down, enforced in review):
  - Only animate `transform` and `opacity`; no layout animations, no blur transitions.
  - 100–200 ms ease-out for state changes, ≤ 250 ms for sheets; no springs on lists; no entrance delays.
  - Prefer CSS transitions/`@starting-style`/View Transitions API for route changes; keep framer-motion only for gestures (swipe/drag) via `LazyMotion` + `domAnimation` + `m.*` (~5 KB instead of ~35 KB), or remove it entirely.
  - Respect `prefers-reduced-motion`.
- Touch feel: `touch-action: manipulation`, `:active` pressed states (scale .98), 44 px targets, `overscroll-behavior: contain`, `-webkit-tap-highlight-color`, safe-area insets for MobileNav, no 300 ms hover-dependent UI on touch.

## Phase 5 — PWA & reliability (1–2 days)
- One service worker (Workbox via vite-pwa, `injectManifest` if custom push handlers are needed) — remove duplicate `public/sw.js`/`dev-dist` from git; set `devOptions.enabled: false`.
- Update flow: `registerType: 'prompt'` with a non-blocking "Update available" toast instead of `skipWaiting` mid-session.
- Cache strategy: precache shell; `StaleWhileRevalidate` for static assets; never cache `/__/auth/*` (already denylisted).
- Verify the Google auth flow still works on custom domains after every SW change (regression from recent commits).

## Phase 6 — Guardrails (ongoing, ½ day setup)
- CI: bundle-size budget (fail if initial JS > N KB gz), Lighthouse CI on the Firebase preview channel.
- Fix lint/TS strictness as files are touched (`currentUser` possibly null in `FCMInitializer`, `any` in messaging service).
- `web-vitals` reporting to Analytics to track INP/LCP in the field.
- Perf checklist in PR template (no `transition-all`, no `layout` prop, no effect-derived state, no unbounded `getDocs`).

## Order & rough effort
| Phase | Effort | Impact on feel |
|-------|--------|----------------|
| 0 Baseline | 0.5 d | — (makes the rest provable) |
| 1 Perceived speed | 1–2 d | ★★★★★ |
| 2 Data layer | 3–5 d | ★★★★★ |
| 3 Bundle/startup | 2–3 d | ★★★★ |
| 4 Lists/forms/animation | 2–3 d | ★★★★ |
| 5 PWA | 1–2 d | ★★ |
| 6 Guardrails | 0.5 d | keeps it fast |

Total ≈ 10–16 working days; Phases 0+1 alone should already remove most of the "sluggish / weird animation" feeling.

## Risks
- Migration off `useApp` touches most screens → keep a compat facade and move route by route (Dashboard → FundDetails → forms).
- Firestore security rules / indexes: batched `in` queries and realtime listeners must be checked against `firestore.rules`.
- Removing dependencies: verify nothing imports them (`grep`) before deleting; build + smoke test each removal.
- Auth/PWA changes are fragile (recent fix commits) → test sign-in on iOS Safari standalone, Android Chrome, and desktop after each PWA/SW change.

## Decisions needed from you
1. OK with the **incremental** approach (keep Firebase + React + Tailwind), rather than switching framework/UI kit?
2. Is the primary target phones/PWA? (Assumed yes; it drives the budgets above.)
3. Are all features (Chatbot, AI transactions, Notes, QR/bank deep links, notifications) staying? Anything cuttable shrinks the work and the bundle.
4. Are existing Firestore documents free to be restructured (e.g. denormalized balances per fund) or must the schema stay as is? Assumed: schema stays.


---

# Measured results (implemented)

Rig (`perf/`): Firebase Auth+Firestore **emulators** with the real `firestore.rules`, a TCP proxy adding 30 ms each way
(Firebase RTT ~100 ms), Playwright + Chrome, mobile viewport 390x844, **4x CPU throttle**, 12 Mbps / 20 ms network,
production build, 5 runs per label, medians. Full table: `perf/results/REPORT-baseline3-vs-v5.md`.
Run it yourself: `cd perf && npm i && ./run.sh <label> <url> 5 && node report.mjs baseline3 <label>`.
Functional regression suite: `node perf/verify.mjs <url>` (16 checks: login, search, list paging, expand, create, persist,
notification delivery, realtime sync between two users) - 16/16 pass.

| Metric (median) | Before | After |
|---|---:|---:|
| Transactions tab (500 tx) first row | 8,023 ms | 607 ms |
| Transactions tab DOM nodes / JS heap | 41,866 / 155 MB | 3,479 / 19 MB |
| Submit transaction -> row visible | 9,270 ms | 311 ms |
| Open "add transaction" sheet | 1,840 ms | 279 ms |
| Login -> dashboard visually settled | 3,504 ms | 1,156 ms |
| Warm relaunch -> settled | 4,048 ms | 1,552 ms |
| Back to dashboard -> settled | 2,140 ms | 306 ms |
| Idle 30 s: Firestore traffic | 1,384 KB / 26 req | 0 KB / 0 req |
| Idle fund page CPU (8 s) / layouts | 2,786 ms / 482 | 390 ms / 2 |
| Login -> Firestore | 22 req / 418 KB | 4 req / 25 KB |
| Fund route JS | 806 KB | 246 KB (+ lazy chart / notes) |

Known costs (measured, not hidden)
- First-ever open of a 500-tx fund: data shown 1.3 s -> 2.2 s with the persistent IndexedDB cache (memory-only: 1.1 s).
  Kept persistence because it is what makes relaunch / flaky-network / offline fast: at 800 ms RTT a relaunched fund
  shows data in 531 ms vs 1,805 ms memory-only. Switch with `VITE_FS_PERSIST=0` at build time if you prefer the other trade.
- Cold-cache JS transferred +74% (extra Firestore persistence code); it is cached by the service worker afterwards.
- Relaunch + open big fund still downloads ~678 KB: the listener revalidates the whole 500-doc result. Next step would be
  incremental sync (query `updatedAt > lastSeen`) or pagination of history.
Caveats: emulator not production Firestore; throttling is simulated; numbers are for relative comparison.
