# Daily Aura Capture

Daily Aura Capture reconstructs a small, dependency-free page-capture bookmarklet and gives it a durable operating record.

The bookmarklet captures only:

- page title;
- page URL;
- up to 600 characters of text you deliberately select;
- capture timestamp.

It does **not** read cookies, tokens, passwords, form values, browser history, or other tabs. The capture payload travels in the destination URL fragment, which browsers do not send to the hosting server. Records remain in the dashboard's local browser storage until you export a TSV.

## Files

| File | Role |
|---|---|
| [`ANCHOR.md`](ANCHOR.md) | Canonical timing, routing, authority, and privacy rules |
| [`index.html`](index.html) | Accessible dashboard shell |
| [`styles.css`](styles.css) | Responsive visual system |
| [`lifecycle.js`](lifecycle.js) | Pure cycle, archive, and scoring rules |
| [`app.js`](app.js) | Local state, timers, modals, scoring, and TSV export |
| [`bookmarklet.js`](bookmarklet.js) | Readable bookmarklet source |
| [`bookmarklet.txt`](bookmarklet.txt) | One-line bookmark address |
| [`data/record-log-authority.tsv`](data/record-log-authority.tsv) | Top-level TSV schema anchor |
| [`data/google-sheets-implementation-log.tsv`](data/google-sheets-implementation-log.tsv) | Low-level Sheets build and formula log |
| [`../wiki/Daily-Aura-Capture.md`](../wiki/Daily-Aura-Capture.md) | GitHub Wiki-ready operating guide |

## Run locally

From the repository root:

```powershell
py -m http.server 8080
```

Open `http://localhost:8080/daily-capture/`. The dashboard creates no server-side data.

Run the dependency-free checks with:

```powershell
node daily-capture/tests/lifecycle.test.js
node daily-capture/tests/bookmarklet.test.js
node daily-capture/tests/schema.test.js
```

## GitHub Pages

After the feature branch is merged, enable GitHub Pages for `main` from the repository root. The dashboard URL will be:

`https://stx-pro.github.io/mini-dev-tools/daily-capture/`

Open that page and drag **STX Capture** to the browser bookmarks bar. The dashboard-generated bookmarklet automatically uses the URL where the dashboard is currently hosted.

## Cycle summary

- Days 1–6: capture at `2400 H / 0000`, `0800 H`, and `1600 H`.
- Day 7: route the six-day run to `TEMP`, `LOG`, or `PERF`.
- Every 5 program days: rate data usefulness, focus, and reuse from 0–5.
- At 24 capture-days: export and archive recommendation (four six-day runs).
- Day 30: average the Day 5, 10, 15, 20, 25, and 30 evaluations into the six-week action readiness score.
- Day 42: six-week horizon.

## Google Sheets handoff

1. Download **Authority TSV** from the dashboard.
2. In Google Sheets, use **File → Import → Upload** and choose **Replace current sheet** or **Insert new sheet**.
3. Keep the runtime data tab named `AUTHORITY_LOG`.
4. Use `data/google-sheets-implementation-log.tsv` as the build checklist for `SETUP`, `EVALUATIONS`, and `ARCHIVE` tabs.

The implementation log is intentionally subordinate to the authority log: formulas may summarize records, but they never silently rewrite the source rows.
