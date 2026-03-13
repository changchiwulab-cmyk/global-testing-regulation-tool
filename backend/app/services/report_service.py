import json
from pathlib import Path
from sqlmodel import Session, select, col
from ..models import Regulation
from ..schemas.report import ReportGenerateRequest


def _fetch_regulations(session: Session, countries: list, domains: list) -> list:
    stmt = select(Regulation).where(col(Regulation.country_id).in_(countries))
    if domains:
        stmt = stmt.where(col(Regulation.domain_code).in_(domains))
    return session.exec(stmt).all()


def generate_excel(session: Session, request: ReportGenerateRequest, output_path: str):
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment

    regs = _fetch_regulations(session, request.countries, request.domains)
    wb = Workbook()
    ws = wb.active
    ws.title = "Summary"

    header_font = Font(bold=True, color="FFFFFF")
    header_fill = PatternFill("solid", fgColor="1E3A5F")
    headers = ["ID", "Country", "Domain", "Title", "Certification", "Mandatory",
               "Timeline (days)", "Cost (USD)", "Issuing Body", "Official URL"]

    for col_idx, h in enumerate(headers, 1):
        cell = ws.cell(row=1, column=col_idx, value=h)
        cell.font = header_font
        cell.fill = header_fill
        cell.alignment = Alignment(horizontal="center")

    alt_fill = PatternFill("solid", fgColor="EEF2F7")
    for row_idx, reg in enumerate(regs, 2):
        fill = alt_fill if row_idx % 2 == 0 else None
        values = [
            reg.id, reg.country_id, reg.domain_code, reg.title_en,
            reg.certification_code or "", reg.mandatory,
            reg.typical_timeline_days, reg.estimated_cost_usd,
            reg.issuing_body or "", reg.official_url or "",
        ]
        for col_idx, val in enumerate(values, 1):
            cell = ws.cell(row=row_idx, column=col_idx, value=val)
            if fill:
                cell.fill = fill

    for column in ws.columns:
        max_len = max((len(str(cell.value or "")) for cell in column), default=0)
        ws.column_dimensions[column[0].column_letter].width = min(max_len + 4, 50)

    # Detail sheets per country
    for country in request.countries:
        country_regs = [r for r in regs if r.country_id == country]
        if not country_regs:
            continue
        ws_c = wb.create_sheet(title=country[:31])
        ws_c.append(["Title", "Domain", "Requirements", "Timeline (days)", "Cost (USD)"])
        for reg in country_regs:
            ws_c.append([
                reg.title_en, reg.domain_code,
                (reg.requirements_en or "")[:500],
                reg.typical_timeline_days, reg.estimated_cost_usd,
            ])

    wb.save(output_path)


def generate_pdf(session: Session, request: ReportGenerateRequest, output_path: str):
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.lib import colors
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont

    regs = _fetch_regulations(session, request.countries, request.domains)
    doc = SimpleDocTemplate(output_path, pagesize=A4, leftMargin=2*cm, rightMargin=2*cm)
    styles = getSampleStyleSheet()
    story = []

    title_style = ParagraphStyle("Title", parent=styles["Title"], fontSize=20, spaceAfter=12)
    h1_style = ParagraphStyle("H1", parent=styles["Heading1"], fontSize=14, spaceAfter=8)
    h2_style = ParagraphStyle("H2", parent=styles["Heading2"], fontSize=11, spaceAfter=6)
    body_style = styles["Normal"]

    company = request.company_name or "Your Company"
    story.append(Paragraph(f"Global Compliance Report: {company}", title_style))
    story.append(Paragraph(f"Countries: {', '.join(request.countries)}", body_style))
    story.append(Spacer(1, 0.5*cm))

    for country in request.countries:
        country_regs = [r for r in regs if r.country_id == country]
        if not country_regs:
            continue
        story.append(Paragraph(f"Country: {country}", h1_style))

        for domain in request.domains:
            domain_regs = [r for r in country_regs if r.domain_code == domain]
            if not domain_regs:
                continue
            story.append(Paragraph(f"Domain: {domain.replace('_', ' ').title()}", h2_style))

            table_data = [["Regulation", "Cert", "Mandatory", "Days", "Cost (USD)"]]
            for reg in domain_regs:
                table_data.append([
                    reg.title_en[:50],
                    reg.certification_code or "-",
                    "Yes" if reg.mandatory else "No",
                    str(reg.typical_timeline_days or "-"),
                    f"${reg.estimated_cost_usd:,.0f}" if reg.estimated_cost_usd else "-",
                ])

            t = Table(table_data, repeatRows=1)
            t.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E3A5F")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#EEF2F7")]),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("PADDING", (0, 0), (-1, -1), 4),
            ]))
            story.append(t)
            story.append(Spacer(1, 0.4*cm))

    doc.build(story)
