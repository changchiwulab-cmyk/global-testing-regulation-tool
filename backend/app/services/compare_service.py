from typing import List, Optional
from statistics import mean
from sqlmodel import Session, select, col
from ..models import Regulation


def _compute_complexity(regs: List[Regulation]) -> str:
    score = 0
    score += min(len(regs) * 10, 40)
    days_list = [r.typical_timeline_days for r in regs if r.typical_timeline_days]
    if days_list:
        avg_days = mean(days_list)
        if avg_days > 180:
            score += 30
        elif avg_days > 90:
            score += 15
    cost_list = [r.estimated_cost_usd for r in regs if r.estimated_cost_usd]
    if cost_list:
        avg_cost = mean(cost_list)
        if avg_cost > 10000:
            score += 30
        elif avg_cost > 3000:
            score += 15
    if score >= 60:
        return "high"
    elif score >= 30:
        return "medium"
    return "low"


def get_comparison_matrix(
    session: Session,
    countries: List[str],
    domains: Optional[List[str]] = None,
) -> dict:
    stmt = select(Regulation).where(col(Regulation.country_id).in_(countries))
    if domains:
        stmt = stmt.where(col(Regulation.domain_code).in_(domains))
    regs = session.exec(stmt).all()

    # Group by country x domain
    matrix: dict = {c: {} for c in countries}
    for reg in regs:
        c = reg.country_id
        d = reg.domain_code
        if d not in matrix[c]:
            matrix[c][d] = []
        matrix[c][d].append(reg)

    # Build output
    result: dict = {}
    for country in countries:
        result[country] = {}
        for domain, domain_regs in matrix[country].items():
            days_list = [r.typical_timeline_days for r in domain_regs if r.typical_timeline_days]
            cost_list = [r.estimated_cost_usd for r in domain_regs if r.estimated_cost_usd]
            certs = list({r.certification_code for r in domain_regs if r.certification_code})
            result[country][domain] = {
                "certifications": sorted(certs),
                "mandatory": any(r.mandatory for r in domain_regs),
                "timeline_days_avg": round(mean(days_list)) if days_list else None,
                "cost_usd_avg": round(mean(cost_list)) if cost_list else None,
                "complexity": _compute_complexity(domain_regs),
                "regulation_count": len(domain_regs),
                "regulation_ids": [r.id for r in domain_regs],
            }

    return result
