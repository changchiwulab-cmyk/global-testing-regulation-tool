from pydantic import BaseModel
from typing import Optional, List
from datetime import date, datetime


class CountryOut(BaseModel):
    id: str
    name_en: str
    name_zh: str
    flag_emoji: Optional[str]
    region: Optional[str]
    currency: Optional[str]


class DomainOut(BaseModel):
    id: int
    code: str
    name_en: str
    name_zh: str
    description: Optional[str]
    icon: Optional[str]


class RegulationSummary(BaseModel):
    id: int
    title_en: str
    title_zh: Optional[str]
    regulation_code: Optional[str]
    certification_code: Optional[str]
    country_id: str
    domain_code: str
    status: str
    mandatory: bool
    summary_en: Optional[str]
    summary_zh: Optional[str]
    typical_timeline_days: Optional[int]
    estimated_cost_usd: Optional[float]
    issuing_body: Optional[str]
    last_verified_date: Optional[date]
    official_url: Optional[str]
    esg_score: Optional[int] = None


class RegulationDetail(RegulationSummary):
    applicability: Optional[str]
    product_categories: Optional[List[str]]
    industry_tags: Optional[List[str]]
    carbon_requirement: Optional[str] = None
    esg_score: Optional[int] = None
    renewable_energy_target: Optional[str] = None
    esg_tags: list[str] = []
    requirements_en: Optional[str]
    requirements_zh: Optional[str]
    testing_procedure: Optional[str]
    accepted_labs: Optional[List[str]]
    renewal_period_months: Optional[int]
    grace_period_notes: Optional[str]
    required_documents: Optional[List[str]]
    reference_docs: Optional[List[dict]]
    non_compliance_penalty: Optional[str]
    effective_date: Optional[date]
    data_source: str
    created_at: datetime
    updated_at: datetime


class PaginatedRegulations(BaseModel):
    items: List[RegulationSummary]
    total: int
    page: int
    page_size: int
    total_pages: int          # frontend uses total_pages
