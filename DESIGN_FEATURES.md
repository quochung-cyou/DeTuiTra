# Features mined from the design references

Each row: what the reference shows → what it becomes in Để Tui Trả → status.
Refs: **R1** green finance (card stack, analytics ring) · **R2** purple budget tracker · **R3** dark fintech · **R4** light dashboard (overview tiles, cash-flow health) · **R5/R6** landscape tablet UI (split panes, rail nav, hatched bars).

| # | Pattern (ref) | In this app | Status |
|---|---|---|---|
| 1 | Overview tiles with "↑5.1% from last month" (R4) | Home + fund: month-over-month delta chips | done (fund) / home |
| 2 | Big net-worth number + sparkline (R1, R2) | Home "Vị thế của bạn": owed vs owing across all funds | done |
| 3 | Quick-payment avatar row (R4) | "Ai nợ ai" across funds, one tap to the fund | done |
| 4 | Donut portfolio ring with Week/Month/Year (R1, R2) | Spend per fund (home), per payer (fund), per category | done |
| 5 | Cash-flow health gauge (R4) | "Mức độ đã cân bằng" gauge | done |
| 6 | Smooth line chart with scrub tooltip, two series (R4, R2) | Area chart + dashed "kỳ trước" comparison line | done |
| 7 | Highlighted-bar column chart (R2, R5) | Monthly bars, tap to highlight | done |
| 8 | Hatched progress bars (R4, R5) | Fund settled %, budget usage | done |
| 9 | Monthly spending limit bar (R4) / goal bar with % marker (R2) | Per-fund monthly budget (new field `budget`), warning colours at 80/100% | todo |
| 10 | Categories with icon + count (R2) | Transaction category (Ăn uống, Di chuyển, ...), auto-guessed from the description, category donut + filter | todo |
| 11 | Highest-expense card (R2) | Insights: biggest expense, busiest day, average per person | todo |
| 12 | Recurring payments list (R1) | "Khoản lặp lại" suggestions: same description paid again → one-tap duplicate | todo |
| 13 | Hide-balance eye toggle (R3) | Privacy toggle for all amounts on home | todo |
| 14 | Card stack / wallet carousel (R1, R3, R4) | Swipeable deck of fund cards (net, members, settled bar) | todo |
| 15 | Request / Send actions (R1, R3) | "Nhắc nợ": share a ready-made reminder message; per-transfer "Trả" shortcut | todo |
| 16 | Status copy: "Positive cash flow for 4 weeks…" (R3) | Plain-language health line on home | todo |
| 17 | Floating pill nav with active label (R4) | Done on mobile; vertical pill rail on landscape/desktop (R5) | todo |
| 18 | Landscape split panes (R5, R6) | Home & fund use list-left / widgets-right at ≥ 768 px wide, short screens included | todo |
| 19 | Filter chips with icon, active = black (R5) | Category chips on transaction list | todo |
| 20 | Splash with wordmark + coins (video) | Login splash | done |
| 21 | Pending invites by email | `invites` collection + rules; auto-join on first login | todo (needs rules deploy) |

Rules of thumb used: every chart is a small SVG component with unit-tested maths (no heavy chart lib on the home path), every number comes from the same helpers the fund page uses, and nothing here removes an existing feature.
