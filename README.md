[![Bounty](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)
[![Rank](https://make.fun/badge/best-household-budget-site-20261126-1457/maezageryan-del/household-budget-ledger/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard)
[![Reward](https://make.fun/badge/best-household-budget-site-20261126-1457/maezageryan-del/household-budget-ledger/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457)

# The Family Ledger — a zero-based household budget

One household, one month, every cent accounted. A working household budget site
for the Alvarez household (Maya + Jordan, two kids) in November 2026. It runs
offline in a web browser on desktop and phone, from its own files — no network,
no build step, no framework.

## The figures

- **Income:** $6,850 a month (Maya $4,200 · Jordan $2,450 · other $200)
- **Spent so far (Nov 1–26):** $5,376 across 34 real transactions
- **Left to spend:** $1,474
- **Savings rate:** 17.5% (target 15%)
- **In the pots:** $8,670 across 4 savings jars

## The pages

- **Dashboard** (`#/`): month at a glance — left to spend, month progress, where the
  money went (donut chart), envelopes with the most room left, this week's spending,
  next bill due.
- **Plan** (`#/plan`): zero-based envelopes. Twelve envelopes planned to exactly the
  $6,850 income, so “left to assign” reads $0. Edit any planned amount and the meter
  re-balances live.
- **Spending** (`#/spending`): all 34 transactions, filterable by envelope, searchable,
  sortable. The add-expense form updates totals, envelopes and charts immediately;
  transactions can be deleted (with undo).
- **Pots** (`#/goals`): four savings jars with progress bars. “Add $25” moves money out
  of the Buffer envelope and into a pot — the Buffer figure drops by the same $25.
- **Review** (`#/review`): planned vs actual bars per envelope, three written insights
  from the month, a what-if tool (one habit change → monthly and yearly saving), and
  the October comparison (Oct spent $5,210 vs Nov $5,376 so far).

## How to open it

Serve the `app/` folder with any static server, for example from this repo:

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `app/index.html` directly in a browser. Changes you make (new expenses,
plan edits, pot moves) are saved in your browser only, via localStorage.

## Files

- `app/index.html` — page shell, navigation, footer
- `app/style.css` — warm paper-ledger look (cream paper, ink navy)
- `app/main.js` — hash router, render, state
- `app/data.js` — the household ledger: income, envelopes, 34 transactions, pots
- `app/views.js` — the five page templates
- `app/charts.js` — plain-canvas donut + bars, no library
- `app/format.js` — money and date helpers
- `main.ts` — copies `app/` + `screenshots/` to the output dir and writes `dossier.json`
- `screenshots/` — four real renders of the site (dashboard, plan, review, phone dashboard)

## Licence

MIT — see [LICENSE](LICENSE).
