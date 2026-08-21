# Daily Aura Capture — Repository Anchor

**Anchor ID:** `STX-MDT-DAC-001`  
**Schema:** `1.0.0`  
**Owner:** `stx-pro`  
**Authority file:** `data/record-log-authority.tsv`

This file freezes the implementation rules that every UI, export, and Google Sheets view must follow.

## 1. Authority order

1. A runtime export matching `record-log-authority.tsv` is the top-level activity record.
2. The repository's `record-log-authority.tsv` header is the canonical schema contract.
3. Browser `localStorage` is a recoverable working copy, not a permanent archive.
4. `google-sheets-implementation-log.tsv` is a low-level build/test log. It may point to authority rows by `record_id`, but cannot redefine them.

## 2. Immutable timing keys

| Key | Value |
|---|---|
| `PROGRAM_HORIZON` | 42 calendar days / 6 weeks |
| `CAPTURE_SLOTS` | `2400`, `0800`, `1600` |
| `CAPTURE_RUN` | Days 1–6 of each 7-day cycle |
| `ROUTE_DAY` | Day 7 |
| `EVALUATION_CADENCE` | Every 5 program days |
| `ARCHIVE_CADENCE` | Every 24 capture-days / four six-day runs |
| `SCORE_CHECKPOINT` | Day 30 |

`2400 H` is stored as the `2400` slot code and represents the local `0000–0759` boundary region. It is displayed as `2400 H / 0000` to avoid treating `24:00` as an HTML time value.

## 3. Route meanings

| Route | Retention intent | Typical content |
|---|---|---|
| `TEMP` | Short-lived; review in the next cycle | drafts, loose references, unresolved captures |
| `LOG` | Durable evidence | decisions, sources, completed work, audit history |
| `PERF` | Measurement and optimization | results, scores, KPIs, performance observations |

Routing never deletes the source capture. It appends a `ROUTE` record.

## 4. Scoring rule

Each five-day evaluation records three integers from 0–5:

- `evaluation_usage`;
- `evaluation_focus`;
- `evaluation_reuse`.

The evaluation percentage is:

`ROUND((usage + focus + reuse) / 15 × 100)`

The Day-30 readiness score is the average of the six evaluation percentages scheduled for Days `5, 10, 15, 20, 25, 30`. A missing due evaluation contributes zero until it is completed. The 30-day score is a checkpoint inside the 42-day action, not the end of the program.

## 5. Archive rule

Count capture-days only; Day-7 routing days do not increment the counter. When the running count reaches a new multiple of 24, the dashboard recommends:

1. export the authority TSV;
2. retain `LOG` and `PERF` records;
3. review `TEMP` records before deletion;
4. store the exported TSV as the recoverable archive package.

The recommendation remains due until acknowledged, even if the dashboard was not opened on the exact 24th capture-day.

## 6. Privacy boundary

The bookmarklet is allowed to read only the active document title, active page URL, deliberate selection, and current timestamp. It must not read or transmit cookies, authentication/session tokens, password fields, general form data, browser history, or other tabs. The capture payload must use a URL fragment and must be cleared from the address bar after import.

## 7. Change rule

Any schema change must:

1. increment `schema_version`;
2. update the authority TSV header and `app.js` export columns together;
3. add a row to the Google Sheets implementation log;
4. explain the migration in the wiki page.
