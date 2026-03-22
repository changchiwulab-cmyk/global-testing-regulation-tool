from sqlmodel import SQLModel, Field
from typing import Optional
from datetime import datetime, date, timezone


class Regulation(SQLModel, table=True):
    __tablename__ = "regulations"

    id: Optional[int] = Field(default=None, primary_key=True)

    # Identity
    title_en: str
    title_zh: Optional[str] = None
    regulation_code: Optional[str] = None       # e.g. "FCC Part 15", "RoHS 2011/65/EU"
    certification_code: Optional[str] = None    # e.g. "CE", "FCC", "UL"
    country_id: str = Field(foreign_key="countries.id")
    domain_code: str                            # references domains.code

    # Classification
    status: str = Field(default="active")       # active | pending | retired
    mandatory: bool = Field(default=True)
    applicability: Optional[str] = None
    product_categories: Optional[str] = None    # JSON array string
    industry_tags: Optional[str] = None         # JSON array string
    carbon_requirement: Optional[str] = Field(default=None)
    esg_score: Optional[int] = Field(default=None)
    renewable_energy_target: Optional[str] = Field(default=None)
    esg_tags: Optional[str] = Field(default=None)  # JSON-encoded list[str]

    # Content
    summary_en: Optional[str] = None
    summary_zh: Optional[str] = None
    requirements_en: Optional[str] = None
    requirements_zh: Optional[str] = None
    testing_procedure: Optional[str] = None
    accepted_labs: Optional[str] = None         # JSON array string
    issuing_body: Optional[str] = None

    # Timelines and Fees
    typical_timeline_days: Optional[int] = None
    estimated_cost_usd: Optional[float] = None
    renewal_period_months: Optional[int] = None
    grace_period_notes: Optional[str] = None

    # Documentation
    required_documents: Optional[str] = None    # JSON array string
    official_url: Optional[str] = None
    reference_docs: Optional[str] = None        # JSON array of {title, url}

    # Penalties
    non_compliance_penalty: Optional[str] = None

    # Metadata
    data_source: str = Field(default="manual")  # manual | scraped | ai_generated
    last_verified_date: Optional[date] = None
    effective_date: Optional[date] = None
    expiry_date: Optional[date] = None
    pinecone_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
