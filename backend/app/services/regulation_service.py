import json
from math import ceil
from typing import Optional, List
from sqlmodel import Session, select, or_, col
from ..models import Regulation, Country, Domain
from ..schemas.regulation import RegulationSummary, RegulationDetail, PaginatedRegulations


def _parse_json_field(value: Optional[str]) -> Optional[List]:
    if not value:
        return None
    try:
        return json.loads(value)
    except (json.JSONDecodeError, TypeError):
        return None


def _to_summary(reg: Regulation) -> RegulationSummary:
    return RegulationSummary(
        id=reg.id,
        title_en=reg.title_en,
        title_zh=reg.title_zh,
        regulation_code=reg.regulation_code,
        certification_code=reg.certification_code,
        country_id=reg.country_id,
        domain_code=reg.domain_code,
        status=reg.status,
        mandatory=reg.mandatory,
        summary_en=reg.summary_en,
        summary_zh=reg.summary_zh,
        typical_timeline_days=reg.typical_timeline_days,
        estimated_cost_usd=reg.estimated_cost_usd,
        issuing_body=reg.issuing_body,
        last_verified_date=reg.last_verified_date,
        official_url=reg.official_url,
        esg_score=reg.esg_score,
    )


def _to_detail(reg: Regulation) -> RegulationDetail:
    return RegulationDetail(
        **_to_summary(reg).model_dump(),
        applicability=reg.applicability,
        product_categories=_parse_json_field(reg.product_categories),
        industry_tags=_parse_json_field(reg.industry_tags),
        carbon_requirement=reg.carbon_requirement,
        esg_score=reg.esg_score,
        renewable_energy_target=reg.renewable_energy_target,
        esg_tags=_parse_json_field(reg.esg_tags) or [],
        requirements_en=reg.requirements_en,
        requirements_zh=reg.requirements_zh,
        testing_procedure=reg.testing_procedure,
        accepted_labs=_parse_json_field(reg.accepted_labs),
        renewal_period_months=reg.renewal_period_months,
        grace_period_notes=reg.grace_period_notes,
        required_documents=_parse_json_field(reg.required_documents),
        reference_docs=_parse_json_field(reg.reference_docs),
        non_compliance_penalty=reg.non_compliance_penalty,
        effective_date=reg.effective_date,
        data_source=reg.data_source,
        created_at=reg.created_at,
        updated_at=reg.updated_at,
    )


def search_regulations(
    session: Session,
    countries: Optional[List[str]] = None,
    domains: Optional[List[str]] = None,
    status: Optional[str] = None,
    mandatory: Optional[bool] = None,
    search: Optional[str] = None,
    certification: Optional[str] = None,
    page: int = 1,
    page_size: int = 20,
    esg_only: Optional[bool] = None,
) -> PaginatedRegulations:
    stmt = select(Regulation)

    if countries:
        stmt = stmt.where(col(Regulation.country_id).in_(countries))
    if domains:
        stmt = stmt.where(col(Regulation.domain_code).in_(domains))
    if status:
        stmt = stmt.where(Regulation.status == status)
    if mandatory is not None:
        stmt = stmt.where(Regulation.mandatory == mandatory)
    if certification:
        certs = [c.strip() for c in certification.split(",")]
        stmt = stmt.where(col(Regulation.certification_code).in_(certs))
    if esg_only:
        query = stmt.where(Regulation.esg_score >= 3)
        stmt = query
    if search:
        term = f"%{search}%"
        stmt = stmt.where(
            or_(
                col(Regulation.title_en).like(term),
                col(Regulation.title_zh).like(term),
                col(Regulation.summary_en).like(term),
                col(Regulation.summary_zh).like(term),
                col(Regulation.regulation_code).like(term),
            )
        )

    all_results = session.exec(stmt).all()
    total = len(all_results)
    pages = ceil(total / page_size) if total > 0 else 1
    offset = (page - 1) * page_size
    page_results = all_results[offset : offset + page_size]

    return PaginatedRegulations(
        items=[_to_summary(r) for r in page_results],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=pages,
    )


def get_regulation_by_id(session: Session, regulation_id: int) -> Optional[RegulationDetail]:
    reg = session.get(Regulation, regulation_id)
    if not reg:
        return None
    return _to_detail(reg)


def get_all_countries(session: Session):
    return session.exec(select(Country)).all()


def get_all_domains(session: Session):
    return session.exec(select(Domain)).all()
