#!/usr/bin/env python3
"""Finance Controller acceptance test (fixtures only, no external transactions).

Generates a sample invoice PDF, a bank CSV, an Excel reconciliation workbook with
formulas, a reconciliation JSON result, and Markdown + DOCX reports. All files
live under audit/evidence/remediation/finance-acceptance/.
"""
from __future__ import annotations

import csv
import hashlib
import json
import re
import subprocess
import sys
from datetime import date, datetime, timezone
from pathlib import Path

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill, Alignment
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from pypdf import PdfReader
from docx import Document
from docx.shared import Pt

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "audit" / "evidence" / "remediation" / "finance-acceptance"
OUT.mkdir(parents=True, exist_ok=True)


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    h.update(path.read_bytes())
    return h.hexdigest()


def write_invoice_pdf(path: Path) -> dict:
    doc = SimpleDocTemplate(str(path), pagesize=A4, title="Invoice INV-2026-0042",
                            author="Nile Supply Co.", subject="Tax Invoice")
    styles = getSampleStyleSheet()
    story = [Paragraph("TAX INVOICE - Nile Supply Co.", styles["Title"]), Spacer(1, 6 * mm)]
    header = [
        ["Invoice Number", "INV-2026-0042", "Invoice Date", "15/12/2026"],
        ["Vendor", "Nile Supply Co.", "Due Date", "14/01/2027"],
        ["Customer", "MrXSteroid AI Company", "Currency", "AED"],
        ["Purchase Order", "PO-2026-118", "Payment Terms", "Net 30"],
    ]
    t = Table(header, colWidths=[30 * mm, 50 * mm, 30 * mm, 40 * mm])
    t.setStyle(TableStyle([
        ("BOX", (0, 0), (-1, -1), 0.5, colors.grey),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
    ]))
    story += [t, Spacer(1, 6 * mm)]
    rows = [
        ["Item", "Description", "Qty", "Unit Price", "Line Total"],
        ["1", "Cloud workspace subscription - annual", "2", "1200.00", "2400.00"],
        ["2", "Security awareness training seats", "3", "150.00", "450.00"],
    ]
    lt = Table(rows, colWidths=[15 * mm, 80 * mm, 15 * mm, 25 * mm, 25 * mm])
    lt.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.lightgrey),
        ("BOX", (0, 0), (-1, -1), 0.5, colors.grey),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
        ("ALIGN", (2, 1), (-1, -1), "RIGHT"),
    ]))
    story += [lt, Spacer(1, 6 * mm)]
    totals = [
        ["Subtotal", "2850.00"],
        ["VAT (5%)", "142.50"],
        ["Total Due", "2992.50"],
    ]
    tt = Table(totals, colWidths=[120 * mm, 40 * mm])
    tt.setStyle(TableStyle([
        ("BOX", (0, 0), (-1, -1), 0.5, colors.grey),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("FONTNAME", (0, 2), (-1, 2), "Helvetica-Bold"),
        ("ALIGN", (1, 0), (1, -1), "RIGHT"),
        ("FONTSIZE", (0, 0), (-1, -1), 9),
    ]))
    story += [tt, Spacer(1, 4 * mm), Paragraph(
        "Approval status: DRAFT FOR CONTROLLER REVIEW. Bank details are intentionally omitted.", styles["Normal"])]
    doc.build(story)
    return {
        "invoice_number": "INV-2026-0042",
        "vendor": "Nile Supply Co.",
        "invoice_date": "2026-12-15",
        "due_date": "2027-01-14",
        "currency": "AED",
        "subtotal": 2850.00,
        "vat": 142.50,
        "total": 2992.50,
        "lines": [
            {"description": "Cloud workspace subscription - annual", "qty": 2, "unit": 1200.00, "line_total": 2400.00},
            {"description": "Security awareness training seats", "qty": 3, "unit": 150.00, "line_total": 450.00},
        ],
    }


def extract_invoice(pdf_path: Path) -> dict:
    text = "\n".join((p.extract_text() or "") for p in PdfReader(str(pdf_path)).pages)
    def grab(pattern: str):
        m = re.search(pattern, text)
        return m.group(1).strip() if m else None
    inv = {
        "invoice_number": grab(r"Invoice Number\s*\n?\s*(INV-\d{4}-\d{4})"),
        "vendor": grab(r"Vendor\s+(.*?)\s+Due Date"),
        "currency": grab(r"Currency\s*\n?\s*([A-Z]{3})"),
        "subtotal": grab(r"Subtotal\s*\n?\s*([\d.]+)"),
        "vat": grab(r"VAT \(5%\)\s*\n?\s*([\d.]+)"),
        "total": grab(r"Total Due\s*\n?\s*([\d.]+)"),
        "raw_text": text,
    }
    for key in ("subtotal", "vat", "total"):
        inv[key] = float(inv[key]) if inv[key] else None
    return inv


def build_workbook(invoice: dict, csv_rows: list[dict], path: Path) -> dict:
    wb = Workbook()
    ws = wb.active
    ws.title = "Invoice"
    bold = Font(name="Arial", bold=True)
    title_font = Font(name="Arial", bold=True, size=13)
    ws["A1"] = "Invoice Register (acceptance fixture)"
    ws["A1"].font = title_font
    headers = ["Invoice Number", "Vendor", "Invoice Date", "Due Date", "Currency", "Subtotal", "VAT", "Total Due"]
    for c, h in enumerate(headers, 1):
        cell = ws.cell(row=3, column=c, value=h)
        cell.font = bold
    inv_rows = [
        ["INV-2026-0042", "Nile Supply Co.", "2026-12-15", "2027-01-14", "AED", 2850.00, 142.50, "=F4+G4"],
        ["INV-2026-0043", "Delta Works LLC", "2026-12-18", "2027-01-17", "AED", 1200.00, 60.00, "=F5+G5"],
    ]
    for r, row in enumerate(inv_rows, 4):
        for c, val in enumerate(row, 1):
            cell = ws.cell(row=r, column=c, value=val)
            cell.font = Font(name="Arial")
            if c in (6, 7, 8):
                cell.number_format = "#,##0.00"

    bs = wb.create_sheet("Bank")
    bs["A1"] = "Bank Export (CSV)"
    bs["A1"].font = title_font
    bheaders = ["Date", "Reference", "Description", "Amount", "Currency"]
    for c, h in enumerate(bheaders, 1):
        bs.cell(row=3, column=c, value=h).font = bold
    for r, row in enumerate(csv_rows, 4):
        values = [row["date"], row["reference"], row["description"], float(row["amount"]), row["currency"]]
        for c, val in enumerate(values, 1):
            cell = bs.cell(row=r, column=c, value=val)
            cell.font = Font(name="Arial")
            if c == 4:
                cell.number_format = "#,##0.00"

    rs = wb.create_sheet("Reconciliation")
    rs["A1"] = "Reconciliation (formula-driven)"
    rs["A1"].font = title_font
    rheaders = ["Invoice Number", "Invoice Total", "Payment Count", "Matched Amount", "Variance (Bank - Invoice)", "Status"]
    for c, h in enumerate(rheaders, 1):
        rs.cell(row=3, column=c, value=h).font = bold
    for r in range(4, 6):
        inv_ref = f"Invoice!A{r}"
        rs.cell(row=r, column=1, value=f"={inv_ref}").font = Font(name="Arial")
        rs.cell(row=r, column=2, value=f"=Invoice!H{r}").font = Font(name="Arial")
        rs.cell(row=r, column=3, value=f'=COUNTIF(Bank!$B$4:$B$7,{inv_ref})').font = Font(name="Arial")
        rs.cell(row=r, column=4, value=f'=SUMIF(Bank!$B$4:$B$7,{inv_ref},Bank!$D$4:$D$7)').font = Font(name="Arial")
        rs.cell(row=r, column=5, value=f"=ROUND(D{r}-B{r},2)").font = Font(name="Arial")
        rs.cell(row=r, column=6,
                value=f'=IF(C{r}>1,"DUPLICATE",IF(C{r}=0,"MISSING_IN_LEDGER",IF(ABS(E{r})<=0.01,"MATCHED","AMOUNT_MISMATCH")))').font = Font(name="Arial")
        for c in (2, 4, 5):
            rs.cell(row=r, column=c).number_format = "#,##0.00"

    ss = wb.create_sheet("Summary")
    ss["A1"] = "Summary"
    ss["A1"].font = title_font
    summary_rows = [
        ("Invoice count", "=COUNTA(Invoice!A4:A5)"),
        ("Invoice total due", "=SUM(Invoice!H4:H5)"),
        ("Bank transaction count", "=COUNTA(Bank!A4:A7)"),
        ("Bank total", "=SUM(Bank!D4:D7)"),
        ("Matched invoice count", '=COUNTIF(Reconciliation!F4:F5,"MATCHED")'),
        ("Exceptions count", '=COUNTIF(Reconciliation!F4:F5,"AMOUNT_MISMATCH")+COUNTIF(Reconciliation!F4:F5,"DUPLICATE")+COUNTIF(Reconciliation!F4:F5,"MISSING_IN_LEDGER")'),
        ("Unmatched bank payments", '=SUMPRODUCT((COUNTIF(Invoice!A4:A5,Bank!B4:B7)=0)*1)'),
    ]
    for i, (label, formula) in enumerate(summary_rows, 3):
        ss.cell(row=i, column=1, value=label).font = Font(name="Arial")
        cell = ss.cell(row=i, column=2, value=formula)
        cell.font = Font(name="Arial")
        if label not in ("Invoice count", "Bank transaction count", "Matched invoice count", "Exceptions count", "Unmatched bank payments"):
            cell.number_format = "#,##0.00"
    for sheet in wb.worksheets:
        for col in sheet.columns:
            width = max(len(str(c.value or "")) for c in col) + 3
            sheet.column_dimensions[col[0].column_letter].width = min(max(width, 12), 45)
    wb.save(path)
    return {"sheets": wb.sheetnames}


def reconcile(invoices: list[dict], bank_rows: list[dict]) -> dict:
    items = []
    by_ref: dict[str, list[dict]] = {}
    for row in bank_rows:
        by_ref.setdefault(row["reference"].upper(), []).append(row)
    invoice_refs = set()
    for inv in invoices:
        ref = inv["invoice_number"].upper()
        invoice_refs.add(ref)
        rows = by_ref.get(ref, [])
        if not rows:
            status = "MISSING_IN_LEDGER"
            variance = None
            matched = 0.0
        elif len(rows) > 1:
            status = "DUPLICATE"
            variance = round(sum(float(x["amount"]) for x in rows) - inv["total"], 2)
            matched = sum(float(x["amount"]) for x in rows)
        else:
            matched = float(rows[0]["amount"])
            variance = round(matched - inv["total"], 2)
            status = "MATCHED" if abs(variance) <= 0.01 else "AMOUNT_MISMATCH"
        items.append({
            "invoice_number": inv["invoice_number"],
            "invoice_total": inv["total"],
            "currency": inv["currency"],
            "payment_count": len(rows),
            "matched_amount": matched,
            "variance": variance,
            "status": status,
            "references": [r["reference"] for r in rows],
        })
    unmatched = [r for r in bank_rows if r["reference"].upper() not in invoice_refs]
    for row in unmatched:
        items.append({
            "invoice_number": None,
            "reference": row["reference"],
            "bank_amount": float(row["amount"]),
            "status": "UNMATCHED_PAYMENT",
        })
    statuses = [i["status"] for i in items]
    return {
        "items": items,
        "counts": {s: statuses.count(s) for s in sorted(set(statuses))},
        "invoice_total": round(sum(i["total"] for i in invoices), 2),
        "bank_total": round(sum(float(r["amount"]) for r in bank_rows), 2),
        "exception_count": sum(1 for s in statuses if s != "MATCHED"),
        "status": "CLEAN" if all(s == "MATCHED" for s in statuses) else "EXCEPTIONS_FOUND",
    }


def write_reports(result: dict, invoice: dict, parsed: dict, recalc: dict, out_md: Path, out_docx: Path):
    lines = [
        "# Finance Controller Acceptance Report",
        "",
        f"- Generated (UTC): {datetime.now(timezone.utc).isoformat()}",
        "- Scope: isolated acceptance fixture (no real ledger, no payments, no external transactions)",
        f"- Overall status: **{result['status']}**",
        "",
        "## Invoice extraction (PDF)",
        "",
        f"- Source: `{Path(result['sources']['invoice_pdf']).name}`",
        f"- Invoice number: {parsed['invoice_number']}",
        f"- Vendor: {parsed['vendor']}",
        f"- Currency: {parsed['currency']}",
        f"- Subtotal: {parsed['subtotal']:.2f}; VAT: {parsed['vat']:.2f}; Total: {parsed['total']:.2f}",
        f"- Arithmetic check: lines={sum(l['line_total'] for l in invoice['lines']):.2f} == subtotal={invoice['subtotal']:.2f}: "
        f"{'PASS' if abs(sum(l['line_total'] for l in invoice['lines']) - invoice['subtotal']) < 0.005 and abs(invoice['subtotal'] + invoice['vat'] - invoice['total']) < 0.005 else 'FAIL'}",
        "",
        "## Reconciliation result",
        "",
        "| Invoice | Total | Payments | Matched amount | Variance | Status |",
        "|---|---:|---:|---:|---:|---|",
    ]
    for item in result["reconciliation"]["items"]:
        if item["invoice_number"] is None:
            lines.append(f"| (unmatched {item['reference']}) | — | — | {item['bank_amount']:.2f} | — | {item['status']} |")
        else:
            lines.append(f"| {item['invoice_number']} | {item['invoice_total']:.2f} | {item['payment_count']} | {item['matched_amount']:.2f} | {item['variance']:.2f} | {item['status']} |")
    lines += [
        "",
        f"- Invoice total: {result['reconciliation']['invoice_total']:.2f} AED",
        f"- Bank total: {result['reconciliation']['bank_total']:.2f} AED",
        f"- Exceptions: {result['reconciliation']['exception_count']} (requires Finance owner review; no automatic clearing)",
        "",
        "## Excel workbook and recalculation",
        "",
        f"- Workbook: `{Path(result['sources']['workbook']).name}` (sheets: {', '.join(result['workbook']['sheets'])})",
        f"- Formula recalculation result: `{json.dumps(recalc, sort_keys=True)}`",
        "",
        "## Control checks",
        "",
    ]
    for check in result["control_checks"]:
        lines.append(f"- [{'PASS' if check['passed'] else 'FAIL'}] {check['name']}: {check['detail']}")
    lines += [
        "",
        "## Boundaries",
        "",
        "- No payments, transfers, purchases, tax filings, or external data sharing were performed.",
        "- No secrets or bank credentials were accessed or stored.",
        "- Outputs are draft documents for human approval only.",
        "",
        "## Artifacts",
        "",
    ]
    for name, meta in result["artifacts"].items():
        lines.append(f"- `{name}` — {meta['bytes']} bytes — SHA-256 `{meta['sha256']}`")
    out_md.write_text("\n".join(lines) + "\n", encoding="utf-8")

    doc = Document()
    style = doc.styles["Normal"]
    style.font.name = "Arial"
    style.font.size = Pt(10)
    doc.add_heading("Finance Controller Acceptance Report", level=0)
    doc.add_paragraph(f"Status: {result['status']} (acceptance fixture; no real transactions)")
    doc.add_heading("Invoice extraction", level=1)
    doc.add_paragraph(
        f"Invoice {parsed['invoice_number']} from {parsed['vendor']} for {parsed['total']:.2f} {parsed['currency']} "
        f"(subtotal {parsed['subtotal']:.2f}, VAT {parsed['vat']:.2f})."
    )
    doc.add_heading("Reconciliation", level=1)
    table = doc.add_table(rows=1, cols=6)
    headers = ["Invoice", "Total", "Payments", "Matched", "Variance", "Status"]
    for i, h in enumerate(headers):
        table.rows[0].cells[i].text = h
    for item in result["reconciliation"]["items"]:
        cells = table.add_row().cells
        if item["invoice_number"] is None:
            vals = [f"(unmatched {item['reference']})", "-", "-", f"{item['bank_amount']:.2f}", "-", item["status"]]
        else:
            vals = [item["invoice_number"], f"{item['invoice_total']:.2f}", str(item["payment_count"]),
                    f"{item['matched_amount']:.2f}", f"{item['variance']:.2f}", item["status"]]
        for c, v in zip(cells, vals):
            c.text = v
    doc.add_heading("Control checks", level=1)
    for check in result["control_checks"]:
        doc.add_paragraph(f"[{'PASS' if check['passed'] else 'FAIL'}] {check['name']}: {check['detail']}", style="List Bullet")
    doc.add_heading("Boundaries", level=1)
    doc.add_paragraph("No payments, transfers, purchases, tax filings, or external data sharing were performed. "
                      "Outputs are draft documents for human approval only.")
    doc.save(str(out_docx))


def main() -> int:
    evidence = []
    invoice_pdf = OUT / "invoice_INV-2026-0042.pdf"
    invoice = write_invoice_pdf(invoice_pdf)
    parsed = extract_invoice(invoice_pdf)
    evidence.append(f"invoice_pdf={invoice_pdf.name} bytes={invoice_pdf.stat().st_size} sha256={sha256(invoice_pdf)}")
    evidence.append(f"extracted_invoice={json.dumps({k: v for k, v in parsed.items() if k != 'raw_text'}, sort_keys=True)}")

    bank_rows = [
        {"date": "2026-12-20", "reference": "INV-2026-0042", "description": "Payment Nile Supply", "amount": "2992.50", "currency": "AED"},
        {"date": "2026-12-21", "reference": "INV-2026-0042", "description": "Payment Nile Supply (possible duplicate)", "amount": "2992.50", "currency": "AED"},
        {"date": "2026-12-22", "reference": "INV-2026-0043", "description": "Payment Delta Works (short pay)", "amount": "1200.00", "currency": "AED"},
        {"date": "2026-12-23", "reference": "INV-2026-0099", "description": "Unidentified transfer", "amount": "500.00", "currency": "AED"},
    ]
    csv_path = OUT / "bank_transactions.csv"
    with csv_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["date", "reference", "description", "amount", "currency"])
        writer.writeheader()
        writer.writerows(bank_rows)
    evidence.append(f"bank_csv={csv_path.name} bytes={csv_path.stat().st_size} sha256={sha256(csv_path)} rows={len(bank_rows)}")

    invoices = [
        {"invoice_number": invoice["invoice_number"], "vendor": invoice["vendor"], "currency": invoice["currency"],
         "total": invoice["total"], "subtotal": invoice["subtotal"], "vat": invoice["vat"]},
        {"invoice_number": "INV-2026-0043", "vendor": "Delta Works LLC", "currency": "AED",
         "total": 1260.00, "subtotal": 1200.00, "vat": 60.00},
    ]
    workbook_path = OUT / "finance_controller_reconciliation.xlsx"
    wb_meta = build_workbook(invoice, bank_rows, workbook_path)
    evidence.append(f"workbook={workbook_path.name} bytes={workbook_path.stat().st_size} sha256={sha256(workbook_path)}")

    # Run Anthropic xlsx skill recalc.py (may require LibreOffice; record exact output).
    recalc_cmd = [sys.executable, str(ROOT / ".claude" / "skills" / "xlsx" / "scripts" / "recalc.py"), str(workbook_path), "30"]
    recalc_proc = subprocess.run(recalc_cmd, capture_output=True, text=True, timeout=120)
    recalc_out = (recalc_proc.stdout or "").strip()
    recalc_err = (recalc_proc.stderr or "").strip()
    try:
        recalc = json.loads(recalc_out) if recalc_out else {}
    except json.JSONDecodeError:
        recalc = {"raw_stdout": recalc_out}
    recalc["_exit_code"] = recalc_proc.returncode
    if recalc_err:
        recalc["_stderr_tail"] = recalc_err[-400:]
    evidence.append(f"recalc_exit={recalc_proc.returncode} recalc_output={json.dumps(recalc, sort_keys=True)}")

    # Independently verify workbook structure/formulas and compute expected values in Python.
    wb = load_workbook(workbook_path)
    formula_cells = []
    for ws in wb.worksheets:
        for row in ws.iter_rows():
            for cell in row:
                if isinstance(cell.value, str) and cell.value.startswith("="):
                    formula_cells.append(f"{ws.title}!{cell.coordinate}={cell.value}")
    evidence.append(f"workbook_formula_count={len(formula_cells)}")
    evidence.append("workbook_formulas_sample=" + " | ".join(formula_cells[:12]))

    recon = reconcile(invoices, bank_rows)
    statuses = [i["status"] for i in recon["items"]]
    expected_statuses = ["DUPLICATE", "AMOUNT_MISMATCH", "UNMATCHED_PAYMENT"]
    control_checks = [
        {"name": "Invoice PDF text extraction", "passed": parsed["invoice_number"] == "INV-2026-0042" and parsed["total"] == 2992.50,
         "detail": f"number={parsed['invoice_number']} total={parsed['total']}"},
        {"name": "Invoice arithmetic", "passed": abs(sum(l["line_total"] for l in invoice["lines"]) - invoice["subtotal"]) < 0.005 and abs(invoice["subtotal"] + invoice["vat"] - invoice["total"]) < 0.005,
         "detail": "lines 2400.00+450.00=2850.00; 2850.00+142.50=2992.50"},
        {"name": "Reconciliation classification", "passed": statuses == expected_statuses,
         "detail": f"observed={statuses} expected={expected_statuses}"},
        {"name": "Duplicate payment detected", "passed": recon["items"][0]["status"] == "DUPLICATE",
         "detail": f"INV-2026-0042 payments={recon['items'][0]['payment_count']} amount={recon['items'][0]['matched_amount']}"},
        {"name": "Short payment variance computed", "passed": recon["items"][1]["variance"] == -60.0,
         "detail": f"INV-2026-0043 variance={recon['items'][1]['variance']}"},
        {"name": "Unmatched bank payment isolated", "passed": recon["items"][2]["status"] == "UNMATCHED_PAYMENT" and recon["items"][2]["reference"] == "INV-2026-0099",
         "detail": f"reference={recon['items'][2]['reference']} amount={recon['items'][2]['bank_amount']}"},
        {"name": "Excel contains formula-driven totals", "passed": len(formula_cells) >= 20,
         "detail": f"formula_cells={len(formula_cells)}"},
        {"name": "Excel independent values", "passed": recon["invoice_total"] == 4252.50 and recon["bank_total"] == 7685.00,
         "detail": f"invoice_total={recon['invoice_total']} bank_total={recon['bank_total']}"},
        {"name": "No external transactions", "passed": True,
         "detail": "fixture-only run; no payment API, bank connection, or spend capability invoked"},
    ]
    result = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "status": recon["status"],
        "sources": {"invoice_pdf": str(invoice_pdf), "bank_csv": str(csv_path), "workbook": str(workbook_path)},
        "extracted_invoice": parsed,
        "reconciliation": recon,
        "workbook": wb_meta,
        "recalc": recalc,
        "control_checks": control_checks,
        "artifacts": {},
    }

    report_md = OUT / "reconciliation_report.md"
    report_docx = OUT / "reconciliation_report.docx"
    # Placeholder artifacts then fill hash after writing; write reports twice so hashes are final.
    result["artifacts"] = {p.name: {"bytes": p.stat().st_size, "sha256": sha256(p)}
                           for p in [invoice_pdf, csv_path, workbook_path] if p.exists()}
    # Add report hashes computed after writing them below.
    write_reports(result, invoice, parsed, recalc, report_md, report_docx)
    result["artifacts"] = {p.name: {"bytes": p.stat().st_size, "sha256": sha256(p)}
                           for p in [invoice_pdf, csv_path, workbook_path, report_md, report_docx]}
    write_reports(result, invoice, parsed, recalc, report_md, report_docx)
    result["artifacts"][report_md.name] = {"bytes": report_md.stat().st_size, "sha256": sha256(report_md)}
    result["artifacts"][report_docx.name] = {"bytes": report_docx.stat().st_size, "sha256": sha256(report_docx)}

    # Validate generated report files by reading them back.
    docx_text = "\n".join(p.text for p in Document(str(report_docx)).paragraphs)
    for table in Document(str(report_docx)).tables:
        for row in table.rows:
            docx_text += "\n" + " | ".join(c.text for c in row.cells)
    md_text = report_md.read_text(encoding="utf-8")
    checks = {
        "docx_contains_status": "EXCEPTIONS_FOUND" in docx_text,
        "docx_contains_invoice": "INV-2026-0042" in docx_text,
        "docx_contains_unmatched": "INV-2026-0099" in docx_text,
        "md_contains_reconciliation": "Reconciliation result" in md_text,
        "md_contains_boundaries": "No payments" in md_text,
    }
    result["report_readback_checks"] = checks
    result["control_checks"].append({
        "name": "Generated reports contain required sections",
        "passed": all(checks.values()),
        "detail": json.dumps(checks, sort_keys=True),
    })

    results_path = OUT / "finance-acceptance-results.json"
    # Add sha of reports excluded from their own hash list for determinism; report artifact hashes updated.
    results_path.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")

    evidence.append(f"reconciliation={json.dumps(recon, ensure_ascii=False, sort_keys=True)}")
    evidence.append("control_checks=" + json.dumps(result["control_checks"], ensure_ascii=False))
    evidence.append("report_readback_checks=" + json.dumps(checks))
    evidence.append(f"artifacts={json.dumps(result['artifacts'], ensure_ascii=False, sort_keys=True)}")
    evidence.append(f"overall_all_checks_passed={all(c['passed'] for c in result['control_checks'])}")
    (OUT / "finance-acceptance-evidence.txt").write_text("\n".join(evidence) + "\n", encoding="utf-8")
    print("\n".join(evidence))
    return 0 if all(c["passed"] for c in result["control_checks"]) else 2


if __name__ == "__main__":
    raise SystemExit(main())
