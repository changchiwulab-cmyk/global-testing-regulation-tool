import pytest
from app.services.planner_service import (
    aggregate_pairs, calculate_parallel, calculate_sequential,
    make_recommendation, PairData,
)


def test_aggregate_pairs_basic():
    rows = [
        {"country_id": "TWN", "domain_code": "PRODUCT_SAFETY",
         "typical_timeline_days": 60, "estimated_cost_usd": 2500},
        {"country_id": "TWN", "domain_code": "PRODUCT_SAFETY",
         "typical_timeline_days": 120, "estimated_cost_usd": 5000},
    ]
    pairs = aggregate_pairs(rows)
    assert len(pairs) == 1
    assert pairs[0].days == 180
    assert pairs[0].cost == 7500


def test_aggregate_pairs_null_treated_as_zero():
    rows = [
        {"country_id": "USA", "domain_code": "COMPANY_REG",
         "typical_timeline_days": None, "estimated_cost_usd": 1000},
    ]
    pairs = aggregate_pairs(rows)
    assert pairs[0].days == 0
    assert pairs[0].cost == 1000


def test_aggregate_pairs_vietnam_dual_company_reg():
    """Vietnam has two COMPANY_REG entries; both are summed into one pair."""
    rows = [
        {"country_id": "VNM", "domain_code": "COMPANY_REG",
         "typical_timeline_days": 90, "estimated_cost_usd": 3000},
        {"country_id": "VNM", "domain_code": "COMPANY_REG",
         "typical_timeline_days": 45, "estimated_cost_usd": 2000},
    ]
    pairs = aggregate_pairs(rows)
    assert len(pairs) == 1
    assert pairs[0].days == 135
    assert pairs[0].cost == 5000


def test_calculate_parallel_uses_max_days():
    pairs = [
        PairData(country="USA", domain="PRODUCT_SAFETY", days=90,  cost=3000),
        PairData(country="TWN", domain="PRODUCT_SAFETY", days=60,  cost=2500),
        PairData(country="VNM", domain="ENV_CHEMICAL",   days=120, cost=15000),
    ]
    result = calculate_parallel(pairs)
    assert result["total_days"] == 120   # MAX
    assert result["total_cost"] == 20500  # SUM


def test_calculate_sequential_applies_discount():
    pairs = [
        PairData(country="USA", domain="PRODUCT_SAFETY", days=100, cost=3000),
        PairData(country="EU",  domain="PRODUCT_SAFETY", days=100, cost=4000),
    ]
    result = calculate_sequential(pairs)
    assert result["total_days"] == pytest.approx(170.0)  # 200 * 0.85
    assert result["total_cost"] == 7000


def test_make_recommendation_parallel_when_savings_over_60():
    rec, savings = make_recommendation(parallel_days=90, sequential_days=200)
    assert rec == "parallel"
    assert savings == 110


def test_make_recommendation_sequential_when_savings_at_or_below_60():
    rec, savings = make_recommendation(parallel_days=150, sequential_days=200)
    assert rec == "sequential"
    assert savings == 50


def test_make_recommendation_sequential_at_boundary_60():
    rec, savings = make_recommendation(parallel_days=140, sequential_days=200)
    assert rec == "sequential"
    assert savings == 60


def test_empty_pairs_handled_gracefully():
    assert calculate_parallel([])["total_days"] == 0
    assert calculate_sequential([])["total_days"] == 0
