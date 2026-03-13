from io import BytesIO
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlmodel import Session, select

from ..database import get_session
from ..models.regulation import Regulation
from ..schemas.planner import PlannerRequest, PlannerResponse, PlannerStrategy, PlannerItem
from ..services.planner_service import (
    aggregate_pairs, calculate_parallel, calculate_sequential, make_recommendation,
)

router = APIRouter(prefix="/planner", tags=["planner"])

_VALID_COUNTRIES = {"USA", "EU", "JPN", "CHN", "TWN", "VNM"}
_VALID_DOMAINS   = {"PRODUCT_SAFETY", "FOOD_MEDICAL", "ENV_CHEMICAL", "COMPANY_REG"}


@router.post("/calculate", response_model=PlannerResponse)
def calculate_plan(req: PlannerRequest, session: Session = Depends(get_session)):
    if not req.countries or not req.domains:
        raise HTTPException(400, "countries and domains must not be empty")
    bad_c = set(req.countries) - _VALID_COUNTRIES
    bad_d = set(req.domains)   - _VALID_DOMAINS
    if bad_c or bad_d:
        raise HTTPException(422, f"Unknown codes: countries={bad_c}, domains={bad_d}")

    stmt = select(Regulation).where(
        Regulation.country_id.in_(req.countries),
        Regulation.domain_code.in_(req.domains),
    )
    regs = session.exec(stmt).all()
    if not regs:
        raise HTTPException(404, "No regulations found for selected combinations")

    rows = [
        {
            "country_id":             r.country_id,
            "domain_code":            r.domain_code,
            "typical_timeline_days":  r.typical_timeline_days,
            "estimated_cost_usd":     r.estimated_cost_usd,
        }
        for r in regs
    ]
    pairs      = aggregate_pairs(rows)
    parallel   = calculate_parallel(pairs)
    sequential = calculate_sequential(pairs)
    recommended, savings = make_recommendation(parallel["total_days"], sequential["total_days"])

    def _to_strategy(d: dict) -> PlannerStrategy:
        return PlannerStrategy(
            total_days=d["total_days"],
            total_cost=d["total_cost"],
            items=[PlannerItem(**i) for i in d["items"]],
        )

    return PlannerResponse(
        parallel=_to_strategy(parallel),
        sequential=_to_strategy(sequential),
        recommended=recommended,
        savings_days=savings,
    )


@router.post("/export")
def export_plan(req: PlannerResponse):
    """Generate a PDF summary report for the planner result."""
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
    from reportlab.lib.styles import getSampleStyleSheet

    # CJK FONTS: Register a CID font so Chinese characters render correctly.
    # Default Helvetica will show blank boxes for Chinese text.
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.cidfonts import UnicodeCIDFont
    pdfmetrics.registerFont(UnicodeCIDFont('STSong-Light'))

    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4)
    styles = getSampleStyleSheet()
    # Override Title/Normal styles to use CJK font
    styles["Title"].fontName = "STSong-Light"
    styles["Normal"].fontName = "STSong-Light"
    elems = []

    elems.append(Paragraph("多國認證時程規劃報告", styles["Title"]))
    elems.append(Spacer(1, 12))

    data = [["策略", "總天數", "總費用 (USD)", "建議"]]
    data.append(["平行",      f"{req.parallel.total_days:.0f}",
                 f"${req.parallel.total_cost:,.0f}",   "✓" if req.recommended == "parallel"   else ""])
    data.append(["序列 ×0.85", f"{req.sequential.total_days:.0f}",
                 f"${req.sequential.total_cost:,.0f}", "✓" if req.recommended == "sequential" else ""])

    t = Table(data)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f4c81")),
        ("TEXTCOLOR",  (0, 0), (-1, 0), colors.whitesmoke),
        ("GRID",       (0, 0), (-1, -1), 1, colors.black),
        ("FONTSIZE",   (0, 0), (-1, -1), 10),
    ]))
    elems.append(t)
    elems.append(Spacer(1, 12))
    elems.append(Paragraph(
        f"建議策略: {req.recommended} | 節省天數: {req.savings_days:.0f} 天",
        styles["Normal"],
    ))

    doc.build(elems)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=planner-report.pdf"},
    )
