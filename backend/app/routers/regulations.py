from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlmodel import Session
from ..database import get_session
from ..services.regulation_service import (
    search_regulations, get_regulation_by_id,
    get_all_countries, get_all_domains,
)
from ..schemas.regulation import (
    PaginatedRegulations, RegulationDetail, CountryOut, DomainOut
)

router = APIRouter(prefix="/regulations", tags=["regulations"])


@router.get("", response_model=PaginatedRegulations)
def list_regulations(
    country: Optional[str] = Query(None, description="Comma-separated country codes"),
    domain: Optional[str] = Query(None, description="Comma-separated domain codes"),
    status: Optional[str] = Query(None),
    mandatory: Optional[bool] = Query(None),
    search: Optional[str] = Query(None),
    certification: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    esg_only: Optional[bool] = Query(None, description="ESG score >= 3 only"),
    session: Session = Depends(get_session),
):
    countries = [c.strip() for c in country.split(",")] if country else None
    domains = [d.strip() for d in domain.split(",")] if domain else None
    return search_regulations(
        session, countries=countries, domains=domains,
        status=status, mandatory=mandatory, search=search,
        certification=certification, page=page, page_size=page_size,
        esg_only=esg_only,
    )


@router.get("/countries", response_model=list[CountryOut])
def list_countries(session: Session = Depends(get_session)):
    rows = get_all_countries(session)
    return [
        CountryOut(
            id=r.id, name_en=r.name_en, name_zh=r.name_zh,
            flag_emoji=r.flag_emoji, region=r.region, currency=r.currency,
        )
        for r in rows
    ]


@router.get("/domains", response_model=list[DomainOut])
def list_domains(session: Session = Depends(get_session)):
    rows = get_all_domains(session)
    return [
        DomainOut(
            id=r.id, code=r.code, name_en=r.name_en, name_zh=r.name_zh,
            description=r.description, icon=r.icon,
        )
        for r in rows
    ]


@router.get("/{regulation_id}", response_model=RegulationDetail)
def get_regulation(regulation_id: int, session: Session = Depends(get_session)):
    reg = get_regulation_by_id(session, regulation_id)
    if not reg:
        raise HTTPException(status_code=404, detail="Regulation not found")
    return reg
