# MES-led batch sheet printing: prototype interface (draft)

Branch `proto/mes-batch-print` · Batch Sheet (공정관리일지) **v256 prototype** = the v254 printing prototype brought up to main **v255** (작업배정 연동 screen removed, automatic sync off; Decision 175 suspended) · updated 2026-12-30
Status: **local prototype only.** Not merged, not deployed, no connection to any MES API. The final connection mechanism will be agreed with the MES developer. Synthetic data: examples from `LOT_FEED_CONTRACT.md` (Decision 175).

## 1. Workflow
TOPSEAL POP **LOT 관리** → the user selects issued batches → **배치시트 출력** → the Batch Sheet print function opens with exactly those batches. The user does not select batches again. The existing recipe check and print preview remain.

## 2. What the prototype does

| Requirement | Prototype behaviour |
|---|---|
| 1. One or several batches from TOPSEAL POP | `rows[]` = the lot-feed rows of the selected batches, unchanged |
| 2. Batch identity | `assignmentId` + `slotNumber` + issued Batch No (`basicLot`). The same assignment and slot sent twice with the same Batch No prints once; with a different Batch No it is rejected as `CONFLICT` |
| 3. Exactly the selected batches, in MES order | One row = one sheet (front + back). The output keeps the order of `rows[]`; nothing is sorted or grouped |
| 4. Partial issue | Each issued row prints on its own. Unissued slots of the same assignment are not needed. "k / N" uses `position` / `activeCount` |
| 5. Layout, recipe master data, calculations | The MES path calls the existing `psheetHtml` / `orderCtx` / `ctxFor` and the same print CSS and page-fit script. No layout or calculation code changed |
| 6. No second selection | `mode: "preview"` opens the existing preview window (print, save HTML, highlights) with the selected batches already in it. Rows that cannot print are listed in the preview header; the valid rows still print |
| 7. LOT 관리 is authoritative | Batch No, Label LOT, production date, shift, mixer and product come from the row. An existing Batch Sheet work order never overrides them |
| 8. Printing without permanent work orders | Yes, see section 3 |

## 3. Printing without creating a work order (requirement 8)
`BS_PRINT` builds a **temporary order object in memory** for each selected row and passes it to `psheetHtml`. Nothing is written: no work order is created, `printedAt` is not set and no batch is added. The tests wrap every write function and count **0 writes**.

- **No work order exists:** recipe defaults are used (ratio 1, no substitutions, no notes). The recipe version is the one recent orders of that product use, otherwise the first version.
- **A work order exists** (`ts-<assignmentId>` from the LOT feed, or an order holding the same Batch No, same product): only its **recipe settings** are read (version, ratio, substitutions, revision basis, notes, linked finished product) and its **recorded actuals** for reprints. Production date, shift, mixer, Batch No and Label LOT still come from LOT 관리.
- `options.useOrder: false` ignores work orders entirely.

Consequence: printing itself does not need work orders. Work orders are still the only place for per-job choices that MES does not send (substitute materials, ratio other than 1, notes, recipe version). See dependencies 3 and 4.

## 4. Interface

### 4.1 Window messaging (proposed)
1. On the user's click on **배치시트 출력**, MES opens `https://<batch-sheet-site>/batch/?bsprint=1`. It must be the click itself, or pop-up blockers stop the window.
2. When recipe data has loaded, the Batch Sheet window posts `{type:"bs-print-ready", version:2}` to `window.opener`.
3. MES posts the request to that window:
```json
{"type":"bs-print","requestId":"r1",
 "rows":[ /* lot-feed rows of the selected batches, in display order */ ],
 "options":{"mode":"preview","strict":false,"useOrder":true}}
```
4. The Batch Sheet window replies to the sender's origin:
```json
{"type":"bs-print-result","requestId":"r1","ok":true,"sheets":2,
 "errors":[{"ref":"MJOB-EXAMPLE-6#2","index":1,"assignmentId":"MJOB-EXAMPLE-6","slotNumber":2,"basicLot":null,"code":"NOT_ISSUED","message":"..."}],
 "warnings":[{"ref":"MJOB-EXAMPLE-9#1 T26123016","code":"LABEL_LOT_REVIEW","message":"..."}],
 "printed":[{"assignmentId":"MJOB-EXAMPLE-6","slotNumber":1,"basicLot":"T26123011","labelLot":"KR261230-01"},
            {"assignmentId":"MJOB-EXAMPLE-9","slotNumber":1,"basicLot":"T26123016","labelLot":null}],
 "html":"<!doctype html>… (only when mode = html)"}
```
- `mode: "preview"`: opens the existing preview window; the user prints there.
- `mode: "html"`: returns the finished document, so MES can print or archive it itself.
- `strict: false` (default): valid rows print, the others are returned in `errors`. `strict: true`: any error stops the whole request.
- `printed[]` lists exactly what was rendered, in order, so MES can record the print against its own batches.
- **Origins:** accepted only from allowed origins (the site itself plus `localStorage['bs.print.origins']` in the prototype; fixed configuration in production). No MES key is used: the rows come from MES itself.

### 4.2 In-page API
`BS_PRINT.render(rows, opts)` → result as above · `BS_PRINT.preview(rows, opts)` · `BS_PRINT.plan(rows, opts)` (validation only) · `BS_PRINT.ready()` · `BS_PRINT.version` = 2

### 4.3 Input row (lot-feed row; extra fields ignored)

| Field | Required | Use on the sheet |
|---|---|---|
| `assignmentId`, `slotNumber` | yes | Identity |
| `status`, `basicLot` | yes | Must be `ISSUED`; `basicLot` = 배치번호 |
| `productCode` (+ `productName`) | yes | Recipe product (must match a Batch Sheet product code) |
| `productionDate` | yes | 제조일자 |
| `shift` | recommended | 주간 / 야간; `null` → 미지정 |
| `mixerName` / `mixerCode` | recommended | 믹서 (M1–M6); unknown → blank |
| `labelLot` | recommended | 라벨 LOT (back page); `reviewRequired: true` → 「검토 필요 (보류)」, blank → `-` |
| `position`, `activeCount` | recommended | "k / N" |
| `targets` | optional | Linked finished product (판매 제품) |
| `assignmentStatus`, `previousProduct`, `hasStarted`, `reviewRequired`, `batchSize` | optional | Checks below |

### 4.4 Errors (row not printed)
`INVALID_ROW` (no assignmentId/slotNumber) · `CONFLICT` (same assignment and slot, different Batch No) · `CANCELLED` · `PREVIOUS_PRODUCT` · `NOT_ISSUED` (status not `ISSUED` or no `basicLot`) · `UNKNOWN_PRODUCT` · `MIXED_PRODUCT` (one assignment, different products) · request level: `NOT_READY`, `ORIGIN_NOT_ALLOWED`, `NOTHING_TO_PRINT`

### 4.5 Warnings (printed anyway)
`USES_WORK_ORDER` · `WORK_ORDER_PRODUCT_DIFFERS` · `BATCH_SIZE_DIFFERS` (MES `batchSize` differs from the recipe Batch Size by more than 0.5%; the sheet keeps the recipe value) · `LABEL_LOT_REVIEW` · `COMPLETED` · `HAS_STARTED` (reprint)

## 5. Remaining technical dependencies
1. **Connection mechanism** (to agree with the MES developer): window messaging as above, a link carrying the rows, or MES calling a print endpoint. The `render` core is independent of the transport.
2. **Product codes:** MES `productCode` must equal the Batch Sheet product code, or the row fails with `UNKNOWN_PRODUCT`.
3. **Recipe version:** MES sends no recipe version. Should LOT 관리 carry it?
4. **Per-job settings without work orders:** substitutions, ratio, notes. If permanent work orders are dropped, decide where these are entered (MES fields, or a lightweight Batch Sheet record keyed by assignmentId).
5. **Batch size:** `batchSize` has no unit in the contract. Should it scale the sheet (ratio), or only be checked?
6. **Print record:** the prototype writes nothing. MES can record `printed[]`; otherwise the Batch Sheet needs a print log (its only write).
7. **Mixer codes:** `mixerName`/`mixerCode` must map to M1–M6.
8. **Hosting and data store:** the print window needs Batch Sheet recipe data: Supabase on GitHub Pages today, the Vexplor connector on `mes-dev` later. The printing code is the same; the `mes-dev` port follows the agreed mechanism.
9. **Origins:** fix the MES origin(s) to accept.
10. **Excel-form recipes** (`extSheetHtml`) take the same path but are not yet tested with real recipe data.

## 6. Files
- `batch/index.html`: `BS_PRINT` module (v254), `psheetDocParts` / `psheetPreview` split, data-loaded signal for `?bsprint=1`
- `_proto/mes-print/index.html`: stand-in for TOPSEAL POP LOT 관리 (contract examples)
- `_tests/mesprint/run.cjs`: 27 checks (`python3 -m http.server 8766`, then `node _tests/mesprint/run.cjs`)

## 7. Test results (synthetic data, no MES)
- `_tests/mesprint`: **27/27 passed** — one batch → 1 sheet · several batches over several assignments · only batch 2 of 2 · MES order kept · duplicate prints once · `CONFLICT` · unissued / previous product / cancelled / unknown product rejected · default prints valid rows and lists the rest · strict mode · Label LOT on the back page, review hold shown · partial issue · date, shift and mixer from LOT 관리 override a work order · shift null → 미지정 · batch size warning · **0 writes** · work order recipe settings reused · existing bulk print unchanged · preview marks nothing printed · origin check · LOT 관리 stand-in → Batch Sheet window round trip · no page errors
- `_tests/lotfeed` (PR #1 work, merged into main): no longer runs on main v255 or on this branch, because v255 removed the connection screen the test fills in. Not a printing issue; the suite needs updating if the LOT feed resumes.
