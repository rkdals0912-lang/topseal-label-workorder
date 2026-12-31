# TOPSEAL POP → Batch Sheet printing: Batch Sheet implementation notes

**v264 prototype · implements the finalized specification, interface version 5** (`LOT_BATCH_SHEET_PRINT_INTERFACE_V5.md`, MES developer, revised 2026-12-30, Decision 177). The specification defines the messages; this file records only how the Batch Sheet side implements it. Earlier drafts (v253–v263) are in the git history.

Status: local prototype. No live MES connection, merge or deployment. `BSP_MES_ORIGINS` in `batch/index.html` is **empty**, so the page accepts no request until the agreed address is added.

## Joint test (synthetic data only)
```
python3 _proto/mes-print/serve.py       # LOT 관리 stand-in http://localhost:8768/ · Batch Sheet http://localhost:8766/batch/
node _tests/mesprint/run.cjs            # 49 checks (needs playwright and pdftotext, about 3 minutes)
node _tests/mesprint/legacy.cjs         # non-MES output compared with origin/main
```
To test a real MES development page instead of the stand-in: `MES_ORIGIN=http://localhost:9000 python3 _proto/mes-print/serve.py`. The server removes the shared-storage connection and adds synthetic recipes in the copy it serves; the repository file is not changed.

## Choices left to the Batch Sheet
| Topic | Implementation |
|---|---|
| Primary product | Front-page title is the Compounding production item, named as in the recipe master. A different MES name is a warning |
| `pressProducts` | 「프레스 완제품」 inside the Press block; above 「포장 · 취출 기록」 if the recipe has no Press process; bottom of the last page on Excel forms. Every entry, name and code, unaltered and wrapped. Empty list: hidden. No `targets`, no work-order product |
| Excel side strip, every page | 배치번호 · 배치 k/N · 라벨 LOT · 근무조 · 제조일자 · 믹서 (date and mixer added because a form may lack those cells) |
| Mixer | `mixerCode` only, through the fixed table `BSP_MIXER_MAP` (now `M1`–`M5`; other codes are added once confirmed). Not in the table: `MIXER_UNMAPPED`, not printed, no override. A different `mixerName` is only a warning |
| Product | Exact `productCode` only. Name-only match: `PRODUCT_NAME_MATCH`; no match: `UNKNOWN_PRODUCT`. Neither prints, no override |
| Recipe family | A product code can belong to several recipe families. A confirmed work order for the same Batch No supplies the family; otherwise the operator chooses it under `RECIPE_VERIFY`. The first family is never assumed. Every recipe of the code switched off and no confirmed work order: `UNKNOWN_PRODUCT` |
| Row checks | Missing or malformed field → `INVALID_ROW` with `fields[]` |
| Results sent to MES | Specification fields, plus `fields[]` in `errors[]`. No recipe data and no document |
| Browser print (Ctrl+P, menu, frame) | Sheets are hidden from print by default. Only the print opened by 인쇄 after a passed check shows them, and only for that print. Any other print gives one notice page. A print started from the review screen is blocked the same way |
| Second `bs-print` in one window | Ignored |
| Confirmed work order | Supplies recipe settings only (family, version, ratio, substitutions, notes) |
