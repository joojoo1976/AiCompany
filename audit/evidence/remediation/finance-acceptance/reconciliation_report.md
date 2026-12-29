# Finance Controller Acceptance Report

- Generated (UTC): 2026-12-29T13:27:10.059751+00:00
- Scope: isolated acceptance fixture (no real ledger, no payments, no external transactions)
- Overall status: **EXCEPTIONS_FOUND**

## Invoice extraction (PDF)

- Source: `invoice_INV-2026-0042.pdf`
- Invoice number: INV-2026-0042
- Vendor: Nile Supply Co.
- Currency: AED
- Subtotal: 2850.00; VAT: 142.50; Total: 2992.50
- Arithmetic check: lines=2850.00 == subtotal=2850.00: PASS

## Reconciliation result

| Invoice | Total | Payments | Matched amount | Variance | Status |
|---|---:|---:|---:|---:|---|
| INV-2026-0042 | 2992.50 | 2 | 5985.00 | 2992.50 | DUPLICATE |
| INV-2026-0043 | 1260.00 | 1 | 1200.00 | -60.00 | AMOUNT_MISMATCH |
| (unmatched INV-2026-0099) | — | — | 500.00 | — | UNMATCHED_PAYMENT |

- Invoice total: 4252.50 AED
- Bank total: 7685.00 AED
- Exceptions: 3 (requires Finance owner review; no automatic clearing)

## Excel workbook and recalculation

- Workbook: `finance_controller_reconciliation.xlsx` (sheets: Invoice, Bank, Reconciliation, Summary)
- Formula recalculation result: `{"_exit_code": 1, "error": "Could not prepare the LibreOffice environment: module 'socket' has no attribute 'AF_UNIX'"}`

## Control checks

- [PASS] Invoice PDF text extraction: number=INV-2026-0042 total=2992.5
- [PASS] Invoice arithmetic: lines 2400.00+450.00=2850.00; 2850.00+142.50=2992.50
- [PASS] Reconciliation classification: observed=['DUPLICATE', 'AMOUNT_MISMATCH', 'UNMATCHED_PAYMENT'] expected=['DUPLICATE', 'AMOUNT_MISMATCH', 'UNMATCHED_PAYMENT']
- [PASS] Duplicate payment detected: INV-2026-0042 payments=2 amount=5985.0
- [PASS] Short payment variance computed: INV-2026-0043 variance=-60.0
- [PASS] Unmatched bank payment isolated: reference=INV-2026-0099 amount=500.0
- [PASS] Excel contains formula-driven totals: formula_cells=21
- [PASS] Excel independent values: invoice_total=4252.5 bank_total=7685.0
- [PASS] No external transactions: fixture-only run; no payment API, bank connection, or spend capability invoked

## Boundaries

- No payments, transfers, purchases, tax filings, or external data sharing were performed.
- No secrets or bank credentials were accessed or stored.
- Outputs are draft documents for human approval only.

## Artifacts

- `invoice_INV-2026-0042.pdf` — 2626 bytes — SHA-256 `670752e500cb80b44ea771e437607c0297f447a8f8f5aae207a5d87520deaf88`
- `bank_transactions.csv` — 310 bytes — SHA-256 `f65f93180d1780a840c670ee08e9e70f98f181c1c4bb8b7a85871e5508865383`
- `finance_controller_reconciliation.xlsx` — 7826 bytes — SHA-256 `2501f4779120304e69dafc73099de1462eec37f1445317d7bf55d01147a8f502`
- `reconciliation_report.md` — 2719 bytes — SHA-256 `933f7d4031160b25b0d6446ff322472cde4944dd0c16dfd1572fda4127d38f91`
- `reconciliation_report.docx` — 37259 bytes — SHA-256 `4437b8c257e3f8656c99959769408d247e0910938b87eed37653107023d3b81d`
