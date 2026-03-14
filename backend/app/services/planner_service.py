from dataclasses import dataclass
from typing import Any
import logging

logger = logging.getLogger(__name__)


@dataclass
class PairData:
    country: str
    domain: str
    days: float
    cost: float


def aggregate_pairs(rows: list[dict[str, Any]]) -> list[PairData]:
    """Collapse each (country, domain) to one PairData by summing days and cost.
    Null values are treated as 0 with a warning log.
    """
    totals: dict[tuple[str, str], dict[str, float]] = {}
    for row in rows:
        key = (row["country_id"], row["domain_code"])
        days_val = row.get("typical_timeline_days") or 0
        cost_val = row.get("estimated_cost_usd") or 0
        if row.get("typical_timeline_days") is None:
            logger.warning("null typical_timeline_days for %s/%s", *key)
        if row.get("estimated_cost_usd") is None:
            logger.warning("null estimated_cost_usd for %s/%s", *key)
        if key not in totals:
            totals[key] = {"days": 0.0, "cost": 0.0}
        totals[key]["days"] += days_val
        totals[key]["cost"] += cost_val
    return [
        PairData(country=k[0], domain=k[1], days=v["days"], cost=v["cost"])
        for k, v in totals.items()
    ]


def calculate_parallel(pairs: list[PairData]) -> dict[str, Any]:
    """Parallel: total_days = MAX(pair_days), total_cost = SUM."""
    if not pairs:
        return {"total_days": 0, "total_cost": 0, "items": []}
    items = [{"country": p.country, "domain": p.domain, "days": p.days, "cost": p.cost} for p in pairs]
    return {
        "total_days": max(p.days for p in pairs),
        "total_cost": sum(p.cost for p in pairs),
        "items": items,
    }


def calculate_sequential(pairs: list[PairData]) -> dict[str, Any]:
    """Sequential: total_days = SUM * 0.85 (doc reuse discount), total_cost = SUM."""
    if not pairs:
        return {"total_days": 0, "total_cost": 0, "items": []}
    items = [{"country": p.country, "domain": p.domain, "days": p.days, "cost": p.cost} for p in pairs]
    return {
        "total_days": sum(p.days for p in pairs) * 0.85,
        "total_cost": sum(p.cost for p in pairs),
        "items": items,
    }


def make_recommendation(parallel_days: float, sequential_days: float) -> tuple[str, float]:
    """Returns (recommended_strategy, savings_days).
    Recommend 'parallel' only when savings_days > 60.
    """
    savings = sequential_days - parallel_days
    return ("parallel" if savings > 60 else "sequential"), savings
