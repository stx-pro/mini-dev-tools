# Daily Aura Capture Bookmarklet

Daily Aura Capture is the anchored bookmarklet workflow in `stx-pro/mini-dev-tools`. It turns the active page into a small, local capture record, then moves that record through a repeatable six-week action cycle.

```mermaid
flowchart LR
    A["Days 1–6<br/>Capture"] --> B["Day 7<br/>Route"]
    B --> C["Repeat<br/>4 runs"]
    C --> D["24 captures<br/>Archive"]
    A -. "Every 5 days" .-> E["Day 30<br/>Score"]
```

## Install

1. Merge the Daily Aura feature into `main`.
2. In the repository, open **Settings → Pages**.
3. Choose **Deploy from a branch**, then `main` and `/ (root)`.
4. Open `https://stx-pro.github.io/mini-dev-tools/daily-capture/`.
5. Drag **STX Capture** from the Bookmarklet panel to the bookmarks bar.

If dragging is blocked, click **Copy code**, create a new bookmark manually, and paste the copied `javascript:` address into its URL field.

## Daily operation

The three rows are eight-hour content regions:

| Slot | Region | Suggested intent |
|---|---|---|
| `2400 H / 0000` | 0000–0759 | boundary / incoming queue |
| `0800 H` | 0800–1559 | build / primary work |
| `1600 H` | 1600–2359 | close / review / handoff |

On any page:

1. optionally select a short useful passage;
2. click **STX Capture**;
3. review the prefilled title, URL, and note;
4. mark `Captured`, `Reviewed`, and/or `Complete`;
5. save the current slot.

The bookmarklet uses the capture timestamp to preselect the nearest slot. It does not save until you press the row's Save button.

## Day 7 routing

Day 7 disables the three capture forms and opens the mini router:

- `TEMP`: working material that still needs a decision;
- `LOG`: durable source, decision, or completion evidence;
- `PERF`: a result or metric used for optimization.

Routing appends a record and never deletes the captures it summarizes.

## Evaluations and the Day-30 score

On Days 5, 10, 15, 20, 25, 30, 35, and 40, rate:

- data usefulness;
- focus / clarity;
- reuse value.

Each signal is 0–5. The Day-30 checkpoint averages the first six evaluation percentages. This gives an early readiness score while the six-week action continues to Day 42.

## Archive checkpoint

One archive block equals four completed six-day capture runs, or 24 capture-days. Day-7 routing does not count as a capture-day. At each new block, the dashboard recommends exporting the authority TSV. The recommendation persists until acknowledged.

## Google Sheets

Import the downloaded TSV into an `AUTHORITY_LOG` tab. Then import `daily-capture/data/google-sheets-implementation-log.tsv` into an `IMPLEMENTATION_LOG` tab and follow its rows to build `SETUP`, `EVALUATIONS`, and `ARCHIVE`.

The hierarchy is deliberate:

1. `AUTHORITY_LOG` is the factual record.
2. `EVALUATIONS` and `ARCHIVE` are calculated views.
3. `IMPLEMENTATION_LOG` records how the views were built and checked.

## Backup and recovery

Dashboard records live only in the browser profile for the dashboard's exact origin. Export before clearing site data, switching dashboard hosts, removing the browser profile, or reaching an archive recommendation. To restore, retain the TSV as the durable record; the initial version intentionally does not auto-import TSV data back into local storage.

## Security boundary

The bookmarklet captures the active title, URL, deliberate selection, and timestamp. It does not collect cookies, session/JWT tokens, passwords, arbitrary form fields, browser history, or other tabs. The payload is placed after `#` in the dashboard URL, so it is not included in the HTTP request to GitHub Pages.
