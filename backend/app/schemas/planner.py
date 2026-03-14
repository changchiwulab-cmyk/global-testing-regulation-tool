from pydantic import BaseModel


class PlannerItem(BaseModel):
    country: str
    domain: str
    days: float
    cost: float


class PlannerStrategy(BaseModel):
    total_days: float
    total_cost: float
    items: list[PlannerItem]


class PlannerRequest(BaseModel):
    countries: list[str]
    domains: list[str]


class PlannerResponse(BaseModel):
    parallel: PlannerStrategy
    sequential: PlannerStrategy
    recommended: str
    savings_days: float
