from typing import Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Query
from sqlmodel import Session, select
from ..database import get_session
from ..models import Country
from ..services.compare_service import get_comparison_matrix

router = APIRouter(prefix="/compare", tags=["compare"])

_DEFAULT_COUNTRIES = "USA,EU,JPN,CHN,TWN,VNM"


@router.get("/matrix")
def comparison_matrix(
    countries: str = Query(_DEFAULT_COUNTRIES, description="Comma-separated country codes"),
    domain: Optional[str] = Query(None, description="Comma-separated domain codes"),
    session: Session = Depends(get_session),
):
    country_list = [c.strip() for c in countries.split(",")]
    domain_list = [d.strip() for d in domain.split(",")] if domain else None

    # Fetch country metadata for richer response
    country_rows_db = session.exec(select(Country)).all()
    country_meta: dict[str, Country] = {c.id: c for c in country_rows_db}

    raw_matrix = get_comparison_matrix(session, countries=country_list, domains=domain_list)

    # Collect all domain codes present across all countries
    all_domains: list[str] = []
    seen: set[str] = set()
    for country_data in raw_matrix.values():
        for d in country_data:
            if d not in seen:
                all_domains.append(d)
                seen.add(d)

    # If a specific domain filter was given, respect that order
    if domain_list:
        all_domains = [d for d in domain_list if d in seen]

    # Build CountryRow objects matching the frontend ComparisonMatrix type
    country_rows = []
    for c_id in country_list:
        meta = country_meta.get(c_id)
        raw_domains = raw_matrix.get(c_id, {})

        domains_out: dict = {}
        for d_code, cell in raw_domains.items():
            domains_out[d_code] = {
                "regulation_count": cell["regulation_count"],
                "certifications": cell["certifications"],
                "avg_timeline_days": cell["timeline_days_avg"],
                "avg_cost_usd": cell["cost_usd_avg"],
                "complexity": cell["complexity"],
                "mandatory_count": 1 if cell.get("mandatory") else 0,
            }

        country_rows.append({
            "country_id": c_id,
            "country_name_en": meta.name_en if meta else c_id,
            "country_name_zh": meta.name_zh if meta else c_id,
            "flag_emoji": meta.flag_emoji if meta else "",
            "domains": domains_out,
        })

    return {
        "countries": country_rows,
        "domains": all_domains,
        "generated_at": datetime.now(timezone.utc).isoformat(),
    }
