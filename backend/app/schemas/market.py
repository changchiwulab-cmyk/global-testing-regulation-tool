from pydantic import BaseModel


class MarketCountry(BaseModel):
    id: str
    name_zh: str
    market_size_usd_b: float
    cagr_pct: float
    year: int
    drivers: list[str]
    challenges: list[str]
    opportunities: list[str]


class MarketIntelligenceResponse(BaseModel):
    countries: list[MarketCountry]
