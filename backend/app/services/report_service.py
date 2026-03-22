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


def register_cjk_font() -> str:
    """Register a CJK-capable font and return its name.

    Tries system fonts first (better glyph coverage), then falls back to
    reportlab's built-in CID fonts.
    """
    import logging
    from reportlab.pdfbase import pdfmetrics

    _logger = logging.getLogger(__name__)

    # Option 1: Arial Unicode MS (macOS / Windows — full CJK + Latin coverage)
    try:
        from reportlab.pdfbase.ttfonts import TTFont
        for path in [
            "/Library/Fonts/Arial Unicode.ttf",
            "C:/Windows/Fonts/ARIALUNI.TTF",
        ]:
            try:
                pdfmetrics.registerFont(TTFont("ArialUni", path))
                return "ArialUni"
            except Exception as exc:
                _logger.warning("CJK font ArialUni at %s not available: %s", path, exc)
                continue
    except Exception as exc:
        _logger.warning("TTFont import not available: %s", exc)

    # Option 2: reportlab CID fonts (no external file needed)
    from reportlab.pdfbase.cidfonts import UnicodeCIDFont
    for name in ["MSung-Light", "STSong-Light", "HeiseiMin-W3"]:
        try:
            pdfmetrics.registerFont(UnicodeCIDFont(name))
            _logger.info("Using CID font: %s", name)
            return name
        except Exception as exc:
            _logger.warning("CJK font %s not available: %s", name, exc)
            continue

    # Fallback: Helvetica (CJK will show as tofu)
    _logger.error(
        "No CJK font could be registered. PDF will render Chinese text as tofu. "
        "Install Arial Unicode MS or ensure reportlab CID fonts are available."
    )
    return "Helvetica"


def create_pdf_doc_with_cjk_styles(output, pagesize=None):
    """Create a SimpleDocTemplate with CJK-capable styles.

    Parameters
    ----------
    output : str or BytesIO
        File path or buffer for the PDF.
    pagesize : tuple, optional
        Page size (default A4).

    Returns
    -------
    (doc, styles, cjk_font) where styles is getSampleStyleSheet()
        with Title and Normal fonts set to the CJK font.
    """
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.platypus import SimpleDocTemplate

    if pagesize is None:
        pagesize = A4

    cjk_font = register_cjk_font()
    doc = SimpleDocTemplate(output, pagesize=pagesize)
    styles = getSampleStyleSheet()
    styles["Title"].fontName = cjk_font
    styles["Normal"].fontName = cjk_font
    return doc, styles, cjk_font


def generate_pdf(session: Session, request: ReportGenerateRequest, output_path: str):
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import cm
    from reportlab.lib import colors
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle

    cjk_font = register_cjk_font()

    regs = _fetch_regulations(session, request.countries, request.domains)
    doc = SimpleDocTemplate(output_path, pagesize=A4, leftMargin=2*cm, rightMargin=2*cm)
    styles = getSampleStyleSheet()
    story = []

    title_style = ParagraphStyle("CJKTitle", parent=styles["Title"],
                                  fontName=cjk_font, fontSize=20, spaceAfter=12)
    h1_style = ParagraphStyle("CJKH1", parent=styles["Heading1"],
                               fontName=cjk_font, fontSize=14, spaceAfter=8)
    h2_style = ParagraphStyle("CJKH2", parent=styles["Heading2"],
                               fontName=cjk_font, fontSize=11, spaceAfter=6)
    body_style = ParagraphStyle("CJKBody", parent=styles["Normal"],
                                 fontName=cjk_font, fontSize=9)

    company = request.company_name or "Your Company"
    story.append(Paragraph(f"全球合規報告: {company}", title_style))
    story.append(Paragraph(f"目標市場: {', '.join(request.countries)}", body_style))
    story.append(Spacer(1, 0.5*cm))

    for country in request.countries:
        country_regs = [r for r in regs if r.country_id == country]
        if not country_regs:
            continue
        story.append(Paragraph(f"國家: {country}", h1_style))

        for domain in request.domains:
            domain_regs = [r for r in country_regs if r.domain_code == domain]
            if not domain_regs:
                continue
            story.append(Paragraph(f"領域: {domain.replace('_', ' ').title()}", h2_style))

            table_data = [["法規名稱", "認證代碼", "強制", "天數", "費用 (USD)"]]
            for reg in domain_regs:
                # Prefer Chinese title; fall back to English
                title = (reg.title_zh or reg.title_en or "")[:60]
                table_data.append([
                    Paragraph(title, ParagraphStyle("cell", fontName=cjk_font, fontSize=7)),
                    reg.certification_code or "-",
                    "是" if reg.mandatory else "否",
                    str(reg.typical_timeline_days or "-"),
                    f"${reg.estimated_cost_usd:,.0f}" if reg.estimated_cost_usd else "-",
                ])

            col_widths = [220, 70, 40, 40, 70]
            t = Table(table_data, colWidths=col_widths, repeatRows=1)
            t.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E3A5F")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), cjk_font),
                ("FONTNAME", (1, 1), (-1, -1), cjk_font),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#EEF2F7")]),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("PADDING", (0, 0), (-1, -1), 4),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]))
            story.append(t)
            story.append(Spacer(1, 0.4*cm))

    doc.build(story)
