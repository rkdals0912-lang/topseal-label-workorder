# MES-led batch sheet printing: prototype interface (draft)

Branch `proto/mes-batch-print` · Batch Sheet (공정관리일지) **v258 prototype** on main v255 · updated 2026-12-30
Status: **local prototype only.** Not merged, not deployed, no connection to any MES API. Kept separate from production. The final data contract and connection mechanism will be agreed with the MES developer. Synthetic data: examples from `LOT_FEED_CONTRACT.md` (Decision 175).

## 0. Scope (MES Director, 2026-12-30)
- **TOPSEAL POP LOT 관리** provides the selected batches and their LOT and production information.
- **Batch Sheet** keeps responsibility for recipe selection and verification, Batch Size, material quantity calculations, recipe settings and batch sheet printing. Once it receives the selected batches, it applies its existing recipe and printing procedures.
- MES `batchSize` is an estimate. v258 removes the discrepancy check: no confirmation, no warning; it is shown for reference only.
- There is no integration-specific exclusion for rework jobs. `hasStarted` and `COMPLETED` are informational warnings only; such batches print like any other.
- Kept from v257: selection validation, MES batch order, preview and printing status.
- To coordinate with the MES developer: the final window messaging interface and print-time LOT revalidation (proposal in 3.2).

## 1. Workflow
TOPSEAL POP **LOT 관리** → the user selects issued batches → **배치시트 출력** → the Batch Sheet window opens with exactly those batches.

1. The Batch Sheet checks the **whole selection** first.
2. If anything needs a decision, it shows the **출력 확인** (print check) screen: every selected batch in MES order, with its status (출력 가능 / 확인 필요 / 출력 불가) and the reason.
3. When every check is resolved, the operator clicks **미리보기 만들기** and the existing preview opens.
4. If nothing needs a decision, the preview opens directly.

The operator never selects batches again. The checks are confirmations, not a second selection.

## 2. Requirements (2026-12-30 request) and prototype behaviour

| # | Requirement | Prototype behaviour |
|---|---|---|
| 1 | Preserve recipe master, layout and calculations | The MES path calls the existing `psheetHtml` / `extSheetHtml` / `orderCtx` / `ctxFor` with the same print CSS and page-fit script. No layout or calculation code changed. Test: the sheet from a confirmed work order is identical to the existing one |
| 2 | Recipe verification when confirmed settings are unavailable | **Confirmed** = an existing work order for the same assignment or Batch No that is confirmed (not draft, not cancelled) and has the same product. If there is none, or only a draft, the operator must check the recipe: pick the recipe version (only active versions), see source, ratio, materials and Batch Size, and tick 「레시피를 확인함」. Changing the version clears the tick. `RECIPE_VERIFY` blocks the preview until done. The check is held in memory for this print only; nothing is saved |
| 3 | ~~MES Batch Size discrepancy check~~ (removed in v258) | Batch Size and material quantities come from the Batch Sheet recipe (the version the operator verified, or the confirmed work order). MES `batchSize` is an estimate, shown on the check screen as 「MES 예상 Batch Size (참고)」 and returned in `selection[].batchSize.mes`. No confirmation, no warning, no scaling |
| 4 | Validate the complete selection before the preview | `validate` / `render` / `preview` check all rows before any document is made. Each row gets a state and reasons. Rows that cannot print (`NOT_ISSUED`, `CANCELLED`, `PREVIOUS_PRODUCT`, `UNKNOWN_PRODUCT`, `MIXED_PRODUCT`, `CONFLICT`, `INVALID_ROW`) are listed in red. If any exist, the operator must tick 「출력할 수 없는 N건을 빼고 진행」 (`EXCLUDE_CONFIRM`). With `strict: true` the request stops instead. The preview header repeats the excluded rows |
| 5 | Preview ≠ physical printing; no print history | Stages are reported separately: `review-required` → `preview-generated` → `print-dialog-opened` → `print-dialog-closed`, plus `html-saved`, `preview-closed`, `cancelled`. `physicalPrintConfirmed` is always `false`: a browser cannot report whether paper was printed. The preview shows 「미리보기만 만듦 · 아직 인쇄되지 않음」, then 「인쇄 창을 열었음 · 실제 인쇄 여부는 확인할 수 없음」. Nothing is recorded (0 writes, `markPrinted` not called) |
| 6 | Product and mixer mappings; Excel-form recipes | Product: by `productCode`. If the code is unknown but the name matches, `PRODUCT_NAME_MATCH` must be confirmed; a different name with a matching code is a warning. Mixer: `mixerName` and `mixerCode` both mapped to M1–M5 (e.g. Mixer 1, MX2, M3); unmapped → `MIXER_UNMAPPED`, name/code disagree → `MIXER_CONFLICT`, both confirmed as 「믹서 칸 비워서 출력」; missing → warning. `BS_PRINT.mappings()` lists all products, active recipe versions (with Excel-form flag) and mixers for checking against MES. Excel-form recipes go through the same path (tested with a representative form, see 6) |
| 7 | MES order, no reselection | Check list, output and `rendered[]` keep the order of `rows[]`. Duplicates print once (`DUPLICATE`). Nothing is sorted or grouped |

Earlier behaviour kept: batch identity = `assignmentId` + `slotNumber` + Batch No; partial issue prints the issued batches; LOT 관리 is authoritative for Batch No, Label LOT, production date, shift (`null` → 미지정), mixer and product; Label LOT on the back page with 「검토 필요 (보류)」 for `reviewRequired`; a confirmed work order supplies only recipe settings (version, ratio, substitutions, notes) and recorded actuals.

## 3. Interface

### 3.1 Window messaging (proposed)
1. On the user's click on **배치시트 출력**, MES opens `https://<batch-sheet-site>/batch/?bsprint=1` (must be the click itself, or pop-up blockers stop it).
2. When recipe data has loaded, the window posts `{type:"bs-print-ready", version:3}` to `window.opener`.
3. MES posts:
```json
{"type":"bs-print","requestId":"r1",
 "rows":[ /* lot-feed rows of the selected batches, in display order */ ],
 "options":{"mode":"preview","strict":false,"useOrder":true}}
```
4. The window replies to the sender's origin, **several times per request**, each `{type:"bs-print-result", requestId, stage, ...}`:

| stage | meaning |
|---|---|
| `review-required` | selection checked; the operator must resolve `review[]` on the check screen. No document yet |
| `preview-generated` | preview made from `rendered[]` (not printed) |
| `print-dialog-opened` / `print-dialog-closed` | the operator opened / closed the browser print dialog. Not proof of printing |
| `lot-revalidated` / `print-blocked` | (with `revalidate:true`) MES confirmed the LOTs just before printing / a LOT changed, was voided or MES did not answer, so the print dialog was not opened (`revalidation.invalid[]`) |
| `html-saved` · `preview-closed` · `cancelled` | operator actions |
| `validated` | (`mode:"validate"`) everything is ready; no document |
| `rendered` | (`mode:"html"`) document returned in `html` |
| `rejected` · `nothing-to-print` | strict stop, origin refused, not ready, or no printable row |

Common fields: `ok`, `sheets`, `selection[]` (every input row in order: `state` ok / review / error / duplicate, `errors`, `review`, `warnings`, product MES → Batch Sheet, mixer MES → Batch Sheet, batch size MES / recipe), `recipes[]` (per assignment: product, family, version, available versions, source `confirmed-work-order` / `draft-work-order` / `recipe-default`, verified, Excel-form, Batch Size, MES Batch Size), `errors[]`, `warnings[]`, `review[]` (open checks), `rendered[]`, `physicalPrintConfirmed:false`.

- `mode:"preview"` (default): operator flow above.
- `mode:"validate"`: check only, so MES can show problems on its own screen before opening the print.
- `mode:"html"`: returns the document only when nothing needs operator confirmation. MES **cannot** send confirmations (`options.review` is ignored over messaging); they are made by the operator in the Batch Sheet window.
- **Origins:** only allowed origins (the site itself plus `localStorage['bs.print.origins']` in the prototype; fixed configuration in production). No MES key: the rows come from MES itself.

### 3.2 Print-time LOT revalidation (proposal, to agree with the MES developer)
A LOT can change between the preview and the moment the operator prints. With `options.revalidate: true`, when the operator clicks 인쇄:
1. Batch Sheet → MES: `{type:"bs-print-revalidate", requestId, revalidateId, batches:[{assignmentId, slotNumber, basicLot, labelLot}]}` (exactly the previewed batches).
2. MES → Batch Sheet: `{type:"bs-print-revalidate-result", requestId, revalidateId, results:[{assignmentId, slotNumber, basicLot, labelLot, valid, status, reason}]}` with the current LOT 관리 state.
3. The print dialog opens only if every batch is `valid:true` with the same Batch No and Label LOT. Otherwise printing stops (`print-blocked`), the preview header names the batches, and the operator starts again from LOT 관리. No answer within 15 s → blocked (`REVALIDATE_TIMEOUT`).

Open points: whether MES or Batch Sheet should own this check; timeout; whether a Label LOT change should block or only re-render.

### 3.3 In-page API
`BS_PRINT.validate(rows,opts)` · `render(rows,opts)` · `preview(rows,{...opts,onStage,revalidate})` · `plan(rows,opts)` · `mappings()` · `ready()` · `version` = 4

### 3.4 Input row (lot-feed row; extra fields ignored)

| Field | Required | Use |
|---|---|---|
| `assignmentId`, `slotNumber` | yes | Identity |
| `status`, `basicLot` | yes | Must be `ISSUED`; `basicLot` = 배치번호 |
| `productCode` (+ `productName`) | yes | Recipe product (code must match; name-only match needs confirmation) |
| `productionDate` | yes | 제조일자 |
| `batchSize` | optional | MES estimate, shown for reference only; never used for the sheet |
| `mixerName` / `mixerCode` | recommended | 믹서 M1–M5 |
| `shift` | recommended | 주간 / 야간; `null` → 미지정 |
| `labelLot`, `reviewRequired` | recommended | 라벨 LOT (back page) or 「검토 필요 (보류)」 |
| `position`, `activeCount` | recommended | "k / N" |
| `targets` | optional | Linked finished product |
| `assignmentStatus`, `previousProduct`, `hasStarted` | optional | Checks |

### 3.5 Codes
- **Cannot print:** `INVALID_ROW` · `CONFLICT` · `CANCELLED` · `PREVIOUS_PRODUCT` · `NOT_ISSUED` · `UNKNOWN_PRODUCT` · `MIXED_PRODUCT`
- **Needs operator confirmation (blocks the preview):** `RECIPE_VERIFY` · `PRODUCT_NAME_MATCH` · `MIXER_UNMAPPED` · `MIXER_CONFLICT` · `EXCLUDE_CONFIRM`
- **Print-time revalidation (blocks the print dialog):** `BATCH_NO_CHANGED` · `LABEL_LOT_CHANGED` · `NO_ANSWER` · MES `status` (e.g. `VOIDED`) · `REVALIDATE_TIMEOUT`
- **Warnings (printed anyway):** `USES_WORK_ORDER` · `USES_DRAFT_WORK_ORDER` · `WORK_ORDER_PRODUCT_DIFFERS` · `PRODUCT_NAME_DIFFERS` · `MIXER_MISSING` · `BATCH_SIZE_UNKNOWN` (recipe Batch Size could not be calculated) · `LABEL_LOT_REVIEW` · `COMPLETED` · `HAS_STARTED` · `DUPLICATE`

## 4. Remaining dependencies and decisions
1. **Connection mechanism and data contract** (with the MES developer): window messaging as above is assumed; multi-stage replies and `validate` mode (v257), print-time revalidation (v258, 3.2).
2. **Product codes:** MES `productCode` must equal the Batch Sheet product code. `BS_PRINT.mappings()` gives the list to compare.
3. **Mixer codes:** the Batch Sheet has **M1–M5**. Confirm MES mixer names/codes map one-to-one.
4. **Recipe version:** MES sends none. Without a confirmed work order the operator chooses and confirms it each time. Should LOT 관리 carry it, or should a confirmed setting be stored (the only write)?
5. **Per-job settings without work orders:** substitutions, ratio, notes. Today only a confirmed work order supplies them.
6. **Print-time LOT revalidation:** agree the messages, timeout and blocking rules in 3.2.
7. **Print history:** deferred. The prototype records nothing and cannot confirm physical printing.
8. **Real recipe data:** Excel-form recipes were tested with a representative synthetic form. A check against the real recipe set (product and mixer lists, each Excel-form recipe) needs the shared recipe data and is not done yet.
9. **Hosting / data store:** GitHub Pages (Supabase) now, Vexplor connector (`mes-dev`) later; the printing code is the same.
10. **Origins:** fix the MES origin(s) to accept.

## 5. Files
- `batch/index.html`: `BS_PRINT` v4 (check screen `#bspOv`, staged results, mapping list), preview badge and print-dialog events for MES requests
- `_proto/mes-print/index.html`: stand-in for TOPSEAL POP LOT 관리 (contract examples), shows every stage received, answers revalidation (with a test switch to void the first batch)
- `_tests/mesprint/run.cjs`: 47 checks (`python3 -m http.server 8766`, then `node _tests/mesprint/run.cjs`)

## 6. Test results (synthetic data, no MES)
`_tests/mesprint`: **47/47 passed** (v258). Includes: no document before recipe check · single, multiple and partial batches · duplicates · all cannot-print codes · whole-selection status per row · exclusion confirmation and strict stop · MES order · `CONFLICT` · Label LOT and review hold · MES Batch Size different or missing: no confirmation or warning, recipe Batch Size printed, MES value kept for reference · operator-chosen version prints its own Batch Size · mixer mapping (Mixer 1 / MX2 / M3 / mixer 4 / MX5 → M1–M5), unmapped and conflicting mixers · name-only product match · mapping list · representative Excel-form recipe (LOT, date, mixer, Batch Size and quantity placeholders, 2 pages) and mixed Excel/standard selection · confirmed work order gives an identical sheet without a check · draft work order needs a check · existing bulk print unchanged · check screen → preview → print dialog events · cancel · direct preview when nothing to check · **0 writes** throughout · origin check · LOT 관리 stand-in round trip (check result first, then `preview-generated` after operator confirmation) · `html` mode cannot bypass confirmations · print-time revalidation: all valid → print dialog; changed Label LOT, voided, missing answer or timeout → print blocked; stand-in round trip both ways · no page errors.

`_tests/lotfeed` (PR #1 work, merged into main) does not run on main v255 because v255 removed the connection screen; unrelated to printing.
