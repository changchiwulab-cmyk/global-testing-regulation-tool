from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlmodel import Session
from ..database import get_session
from ..services.compare_service import get_comparison_matrix

router = APIRouter(prefix="/compare", tags=["compare"])


@router.get("/matrix")
def comparison_matrix(
    countries: str = Query(..., description="Comma-separated country codes"),
    domain: Optional[str] = Query(None, description="Comma-separated domain codes"),
    session: Session = Depends(get_session),
):
    country_list = [c.strip() for c in countries.split(",")]
    domain_list = [d.strip() for d in domain.split(",")] if domain else None
    matrix = get_comparison_matrix(session, countries=country_list, domains=domain_list)
    return {"countries": country_list, "domains": domain_list, "matrix": matrix}
