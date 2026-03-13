from pydantic import BaseModel
from typing import Optional, List


class AIQueryRequest(BaseModel):
    question: str
    session_id: Optional[str] = None
    country_filter: Optional[List[str]] = None
    domain_filter: Optional[List[str]] = None


class RegulationSource(BaseModel):
    regulation_id: int          # frontend uses regulation_id (not id)
    title_en: str
    country_id: str
    domain_code: str
    regulation_code: Optional[str]
    relevance_score: float


class AIQueryResponse(BaseModel):
    answer: str
    sources: List[RegulationSource]
    session_id: str
    tokens_used: int
