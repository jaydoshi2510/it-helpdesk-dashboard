# IT Helpdesk Dashboard

A single-page IT helpdesk dashboard — ticket queue, SLA health, and workload charts — built with plain HTML, CSS, and JavaScript. No build step, no dependencies, no framework: open `index.html` and it works.

## The problem

A support lead starting a shift needs three answers fast: *what is open, what is about to breach SLA, and where is the workload concentrated?* Ticketing systems bury that behind filters and reports. This dashboard puts it on one screen: KPI cards for open / breached / at-risk / resolved, charts by category and priority, and a queue sorted by SLA urgency so the next ticket to work is always at the top.

## Features

- **KPI cards** — open tickets (with unassigned count), SLA breached, SLA at risk (due within 4 hours), resolved
- **SLA engine** — deadlines from priority targets (P1 4h · P2 8h · P3 24h · P4 72h); every ticket is classified breached / at-risk / on-track / done with a plain-language label like `Breached by 2.0h` or `3.5h left`
- **Canvas charts, hand-drawn** — horizontal bar chart of open tickets by category and a doughnut by priority, rendered with the Canvas 2D API (no chart library)
- **Live filtering** — search by subject/requester/assignee/#id, filter by status and priority; the table re-renders instantly and stays sorted by SLA deadline
- **Sample data that always demonstrates correctly** — tickets are generated relative to the current time, so breached/at-risk states are realistic whenever you open it
- **Responsive + accessible** — CSS grid layout, labelled controls, `aria-label`s on charts, visible focus states

## Tech

HTML5, CSS3 (grid, custom properties), vanilla JavaScript (ES2020). Tests use Node's built-in test runner — still zero dependencies.

## Setup / usage

```bash
git clone https://github.com/jaydoshi2510/it-helpdesk-dashboard.git
cd it-helpdesk-dashboard
open index.html        # macOS; or just double-click the file
```

Or serve it locally (optional):

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

With the included sample data the dashboard shows:

```
Open tickets   12   (5 unassigned)
SLA breached    2   (VPN outage P1, export error P3)
SLA at risk     3
Resolved        3   (of 15 tickets in sample)
Open by priority:  P1: 2 · P2: 2 · P3: 5 · P4: 3
Open by category:  Network 2 · Email 2 · Authentication 2 ·
                   Hardware 2 · Account 2 · Software 2
```

## How it works

- `index.html` — page structure: KPI cards, two chart canvases, filter controls, ticket table
- `styles.css` — layout, cards, priority/SLA badges, responsive grid
- `app.js` — sample data, the SLA/stats/filter logic as pure functions, canvas chart drawing, and rendering. The pure functions are exported for Node, which is how the tests exercise the exact code the browser runs
- To use real data, replace `buildTickets()` with a `fetch()` to a ticketing API (Jira, Zendesk, Freshdesk, …) returning the same ticket shape; the stats, charts, and table need no changes

## Tests

```bash
node --test
```

5 tests covering sample-data generation, SLA deadline calculation, breached/at-risk classification, stats consistency (category and priority totals match the open count), and search/status/priority filtering.

## Project structure

```
index.html                  # dashboard page
styles.css                  # styling, badges, responsive layout
app.js                      # data, SLA logic, charts, rendering
tests/
  dashboard.test.js         # Node built-in test runner
```

## What this demonstrates

The operational view of IT support: SLA awareness, priority-based queue management, and spotting unassigned/at-risk work before it breaches — plus front-end fundamentals (DOM rendering, canvas, responsive CSS) without hiding behind a framework. Built as a portfolio project with simulated sample tickets.

## Future improvements

- Connect to a real ticketing API (Jira/Zendesk) with `fetch()`
- Assignee workload chart and average resolution time
- Auto-refresh with a visible "last updated" countdown

## License

MIT — see [LICENSE](LICENSE).
