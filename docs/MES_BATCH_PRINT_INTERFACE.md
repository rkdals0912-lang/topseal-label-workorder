# MES-led batch sheet printing: prototype interface (draft)

Branch `proto/mes-batch-print` · Batch Sheet (공정관리일지) **v253 prototype** · 2026-12-29
Status: **local prototype only.** Not merged, not deployed, no connection to any MES API. Final integration waits for the
finalized MES LOT 관리 workflow. Synthetic data: examples from `LOT_FEED_CONTRACT.md` (Decision 175).

## 1. Confirmed direction
- TOPSEAL POP **LOT 관리** issues Batch Nos and manages Label LOTs.
- One job assignment can hold several individually issued batches.
- MES users select issued batches in LOT 관리 and start batch sheet printing.
- The Batch Sheet program renders and prints the sheets.

## 2. Existing printing, reviewed and isolated

| Part | Function | Inputs |
|---|---|---|
| One batch, front + back page | `psheetHtml(order, k, N, lot)` (Excel-form recipes go through `extSheetHtml`) | Recipe data `DATA` + revisions `DB.recipes` (via `orderCtx` → `ctxFor`), `DB.master`; order fields `fam, prod, prodName, type, ratio, subs, rcBase, mixer, shift, date, note, fcode, fname`; recorded actuals from `DB.batches` matched by `order.id` + `k` |
| A4 document | **new** `psheetDocParts(html, date, n)`: the same `PRINT_CSS`, highlight styles and page-fit script as before | — |
| Preview window | **new** `psheetPreview(html, date, n, ids)`: the same window (print / save HTML / highlight options) | `ids` = orders to mark as printed |
| Existing bulk print | `printSheets(orders)`: unchanged behaviour, now calls the two functions above | Saved work orders |

The layout, recipe data and calculations are unchanged: the MES path calls the same `psheetHtml`. A test confirms that a sheet rendered through the MES path is identical to the one `printSheets` produces for the same order.

## 3. Printing without creating a work order: yes
`BS_PRINT` builds a **temporary order object in memory** for each selected assignment and passes it to `psheetHtml`. Nothing is written: no work order is created, `printedAt` is not set and no batch is added. The tests count every write function and find **0 writes**.

- **Existing work order found** (`ts-<assignmentId>` from LOT sync, or an order with the same Batch No, same product): its recipe settings are **read**: substitutions, ratio, notes, linked finished product, recorded actuals. The selected batches' Batch Nos, production date, mixer and shift from MES are used.
- **No work order:** recipe defaults are used: ratio 1, no substitutions, no notes. Recipe version: the one recent orders use for that product, otherwise the first.
- `options.useOrder: false` always uses recipe defaults.

## 4. Interface

### 4.1 Window messaging (proposed for MES)
1. On the user's click in LOT 관리, open `https://<batch-sheet-site>/batch/?bsprint=1`. This must be a user click, because pop-up blockers stop other openings.
2. When its data has loaded, the Batch Sheet window sends `{type:'bs-print-ready', version:1}` to `window.opener`.
3. MES posts:
```json
{"type":"bs-print","requestId":"r1",
 "rows":[ /* lot-feed rows of the selected batches, unchanged */ ],
 "options":{"mode":"preview","strict":true,"useOrder":true}}
```
4. The Batch Sheet window replies to the sender's origin:
```json
{"type":"bs-print-result","requestId":"r1","ok":true,"sheets":2,
 "errors":[],"warnings":[{"ref":"MJOB-EXAMPLE-9","code":"LABEL_LOT_REVIEW","message":"..."}],
 "printed":[{"assignmentId":"MJOB-EXAMPLE-1","slotNumber":1,"basicLot":"T26115001"}],
 "html":"<!doctype html>… (only when mode = html)"}
```
- `mode: "preview"` opens the existing preview window. The user then prints or saves it there.
- `mode: "html"` returns the document, so MES can print or archive it itself.
- **Origins:** requests are accepted only from allowed origins. In the prototype these are the site itself plus a comma-separated list in `localStorage['bs.print.origins']`. For production, the MES origin is fixed in configuration.
- No MES key is used or needed: the rows come from MES itself.

### 4.2 In-page API (same window)
`BS_PRINT.render(rows, opts)` → result as above · `BS_PRINT.preview(rows, opts)` · `BS_PRINT.plan(rows, opts)` (validation only) · `BS_PRINT.ready()`

### 4.3 Input row (subset of the lot-feed row; extra fields are ignored)

| Field | Required | Use |
|---|---|---|
| `assignmentId`, `slotNumber` | yes | Identity; duplicate selections print once |
| `status`, `basicLot` | yes | Must be `ISSUED` with a Batch No |
| `productCode` (+ `productName`) | yes | Matched to a Batch Sheet recipe product |
| `productionDate` | yes | 제조일자 on the sheet |
| `position`, `activeCount` | recommended | "k / N" on the sheet; default order of selection |
| `mixerCode`/`mixerName`, `shift` | recommended | 믹서; shift null → 미지정 |
| `targets` | optional | Linked finished product (판매 제품) |
| `assignmentStatus`, `previousProduct`, `hasStarted`, `reviewRequired`, `batchSize` | optional | Checks and warnings below |

### 4.4 Errors (row not printed)
| Code | When |
|---|---|
| `NOT_ISSUED` | status is not `ISSUED`, or no `basicLot` |
| `PREVIOUS_PRODUCT` | `previousProduct: true` |
| `CANCELLED` | `assignmentStatus: CANCELLED` |
| `UNKNOWN_PRODUCT` | product code not found among Batch Sheet recipes |
| `MIXED_PRODUCT` | selected rows of one assignment carry different products |
| `INVALID_ROW` | `assignmentId` or `slotNumber` missing |
| `NOT_READY`, `ORIGIN_NOT_ALLOWED`, `NOTHING_TO_PRINT` | window not loaded · origin not allowed · nothing valid selected |

With `strict: true` (the default), any error stops the whole request. With `strict: false`, the valid rows are printed and the errors are listed.

### 4.5 Warnings (printed anyway)
`USES_WORK_ORDER`, `WORK_ORDER_PRODUCT_DIFFERS`, `BATCH_SIZE_DIFFERS` (MES `batchSize` differs from the recipe Batch Size by more than 0.5%; the sheet uses the recipe value), `LABEL_LOT_REVIEW` (the batch sheet shows no Label LOT; label printing stays on hold), `COMPLETED`, `HAS_STARTED` (reprint).

## 5. Remaining technical dependencies and open points
1. **Product codes:** MES `productCode` must equal the Batch Sheet recipe product code. Otherwise the request fails with `UNKNOWN_PRODUCT`.
2. **Batch size:** the contract's `batchSize` has no unit. The sheet keeps the recipe Batch Size (ratio 1 unless a work order sets it). Should the MES batch size scale the sheet?
3. **Recipe version:** MES does not send a recipe version (type). Today it is chosen from recent orders, otherwise the first version. Should MES send it?
4. **Substitutions, notes, mixer changes:** these come only from an existing Batch Sheet work order. If permanent work orders are dropped, decide where they are entered.
5. **Print history:** the prototype records nothing. Choose whether MES records the print (it already has the rows) or the Batch Sheet keeps a print log. A log would be the only write.
6. **Recorded actuals on reprint:** shown only when a linked work order has batches in the Batch Sheet.
7. **Hosting and sign-in:** the print window needs the Batch Sheet data store, today Supabase on GitHub Pages and later the Vexplor connector (`mes-dev`). The printing code is the same in both. The Vexplor port follows once the workflow is final.
8. **Origins:** fix the MES origin(s) to accept, e.g. `topseal-mes-staging.onrender.com` and the Vexplor domains.
9. **Label LOTs:** printed by the label app, not on the batch sheet. The `reviewRequired` hold stays there.
10. **Not yet covered by tests:** recipes with an Excel form (`extSheetHtml`) take the same path; they need checking with real recipe data.

## 6. Prototype files
- `batch/index.html`: `BS_PRINT` module, `psheetDocParts` / `psheetPreview` split, a data-loaded signal for `?bsprint=1`
- `_proto/mes-print/index.html`: a page standing in for LOT 관리 (contract examples, checkboxes, mapping of B1/B2 to real product codes)
- `_tests/mesprint/run.cjs`: 21 checks (`python3 -m http.server 8766`, then `node _tests/mesprint/run.cjs`)

## 7. Test results (synthetic data, no MES): 21/21 passed
One batch → 1 sheet (2 pages) · several batches over several assignments → 3 sheets (6 pages) · only batch 2 of 2 · a duplicate selection prints once · UNISSUED, VOIDED/previous product, CANCELLED and an unknown product are rejected · strict and non-strict modes · COMPLETED, started and review-required rows print with warnings · shift null → 미지정 · batch size difference warned · **0 data writes** · with an existing work order, the sheet is identical to the existing print · existing bulk print unchanged · preview marks nothing as printed · only allowed origins accepted · LOT 관리 page → Batch Sheet window message round trip (2 batches → 2 sheets) · no page errors.
