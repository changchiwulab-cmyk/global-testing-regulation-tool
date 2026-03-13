# TIC Platform Expansion — Design Spec
**Date:** 2026-03-13
**Status:** Approved
**Source:** 檢測產業分析.pdf (Tim Cook 管理理念分析台灣與越南 TIC 產業)

---

## 1. Background & Motivation

The existing app covers USA, EU, Japan, China — but the industry analysis PDF identifies **Taiwan** and **Vietnam** as the two most strategically important TIC markets for the target audience. Key data points:

- 🇹🇼 Taiwan TIC: ~$2.508B (2025), CAGR 3.8–7.4%
- 🇻🇳 Vietnam TIC: ~$120B market, high-speed growth driven by export manufacturing

The PDF also surfaces three functional gaps not currently served:
1. Market intelligence (size, growth, competitive landscape)
2. ESG / carbon compliance requirements (increasingly mandatory globally)
3. Certification timeline optimization (parallel vs sequential multi-country entry)

---

## 2. User Roles

This expansion serves **two audiences simultaneously**:

| Role | Need |
|------|------|
| **Manufacturer** (台灣製造商) | How to certify products for target markets; timeline & cost planning |
| **TIC Business** (檢測業者/實驗室) | Market opportunity intelligence; ESG service positioning |

---

## 3. Scope

### 3.1 New Markets
Add two countries with full data coverage:

| Code | Country | Regulations | Domains covered |
|------|---------|------------|-----------------|
| `TWN` | 🇹🇼 台灣 (Taiwan) | ~5 | All 4 domains |
| `VNM` | 🇻🇳 越南 (Vietnam) | ~5 | All 4 domains |

**Taiwan regulations (seed data):**
1. BSMI 商品檢驗標誌 — 產品安全認證 (PRODUCT_SAFETY)
2. TAF 實驗室認證 (ISO 17025) — 產品安全認證 (PRODUCT_SAFETY)
3. TFDA 醫療器材許可證 — 食品/醫療 (FOOD_MEDICAL)
4. 環保署毒化物管理法 — 環境/化學 (ENV_CHEMICAL)
5. 台灣公司設立登記 — 公司設立 (COMPANY_REG)

**Vietnam regulations (seed data):**
1. QUATEST / CR 強制認證 — 產品安全認證 (PRODUCT_SAFETY)
2. MOH 醫療器材登記 — 食品/醫療 (FOOD_MEDICAL)
3. MONRE 環境影響評估 — 環境/化學 (ENV_CHEMICAL)
4. DOIT 工廠設立許可 — 公司設立 (COMPANY_REG)
5. 越南企業法公司設立 — 公司設立 (COMPANY_REG)

> Note: Vietnam has two COMPANY_REG entries (DOIT factory permit + Enterprise Law entity registration) because they are distinct legal requirements applied at different stages. The planner aggregates per-domain using **SUM** within a domain, so Vietnam COMPANY_REG will correctly show combined time and cost.

**All TWN/VNM seed regulations MUST include non-null `typical_timeline_days` and `estimated_cost_usd`.** The planner calculation depends on these fields. Any null value will be treated as 0 (i.e., skipped in aggregation) with a warning log.

### 3.2 ESG / Carbon Compliance Fields

Add 4 optional fields to existing `regulations` table:

```python
# SQLModel fields (stored in SQLite — must match existing JSON-string pattern)
carbon_requirement: Optional[str]      # e.g. "供應商需減碳 30% by 2030"
esg_score: Optional[int]               # 1–5 scale (5 = strictest ESG requirements)
renewable_energy_target: Optional[str] # e.g. "100% 再生能源 by 2025"
esg_tags: Optional[str]                # JSON-encoded string, e.g. '["carbon","waste"]'
                                       # Matches existing pattern: product_categories, industry_tags
                                       # Deserialized to list[str] in Pydantic response schema
```

**UI changes:**
- `/regulations` list: add ESG score badge (green leaf icon) on cards with `esg_score >= 3`
- `/regulations/[id]` detail: new "ESG 合規要求" section showing all 4 ESG fields
- `/regulations` filter sidebar: add "ESG 相關" checkbox filter

### 3.3 New Page: `/market-intelligence`

**Purpose:** TIC market size, growth trends, and competitive landscape per country.

**Data source:** Static JSON file (`backend/data/market_intelligence.json`) — updated manually, no DB table needed.

**Components:**
1. **Market Cards Row** — one card per country showing market size (USD billions) and CAGR %
2. **Bar Chart** — market size comparison across 6 countries (Recharts `BarChart`)
3. **Line Chart** — projected growth 2025→2033 per country (Recharts `LineChart`)
4. **Country Detail Panel** — click any country to expand: key drivers, challenges, opportunities (from PDF data)

**API endpoint:**
```
GET /api/v1/market/intelligence
→ { countries: [{ id, name_zh, market_size_usd_b, cagr_pct, year, drivers, challenges, opportunities }] }
```
> `opportunities` is included in the API response (sourced from `market_intelligence.json`) and displayed in the Country Detail Panel.

**Navigation:** Add "市場情報" link to top navbar (between "國家比較" and "AI 助手").

### 3.4 New Page: `/planner`

**Purpose:** Multi-country certification path optimizer — calculate parallel vs sequential timeline and total cost.

**UI Flow (3-step wizard):**

```
Step 1: 選目標市場    → multi-select country buttons (all 6 countries)
Step 2: 選法規領域    → multi-select domain checkboxes
Step 3: 查看規劃結果  → timeline comparison + Gantt chart + download
```

**Calculation logic (backend):**

**Aggregation unit:** First, collapse each (country, domain) pair into a single representative value:
- `pair_days = SUM(typical_timeline_days)` for all regulations in that country-domain (null → 0)
- `pair_cost = SUM(estimated_cost_usd)` for all regulations in that country-domain (null → 0)

Then across all selected (country, domain) pairs:

```
Parallel strategy:
  total_days = MAX(pair_days across all pairs)   # longest single track determines total
  total_cost = SUM(pair_cost across all pairs)   # all run simultaneously, costs still stack

Sequential strategy:
  total_days = SUM(pair_days across all pairs) × 0.85   # 15% document reuse discount
  total_cost = SUM(pair_cost across all pairs)

savings_days = sequential.total_days - parallel.total_days
recommended  = "parallel" if savings_days > 60 else "sequential"
```

> The parallel strategy uses pure MAX (no fixed adder). The 0.85 sequential discount reflects shared documentation, legal entity setup, and test report reuse across markets.

**API endpoints:**
```
POST /api/v1/planner/calculate
Body: { countries: string[], domains: string[] }
→ {
    parallel:   { total_days, total_cost, items: [{country, domain, days, cost}] },
    sequential: { total_days, total_cost, items: [{country, domain, days, cost}] },
    recommended: "parallel" | "sequential",
    savings_days: number
  }

POST /api/v1/planner/export
Body: same as /calculate response
→ PDF file (application/pdf)
```

**Error responses for `/planner/calculate`:**
| Code | Condition |
|------|-----------|
| 400 | `countries` or `domains` array is empty |
| 422 | Unknown country code or domain code |
| 404 | No regulations found for any of the selected country-domain combinations |

**Gantt chart:** Horizontal bar chart per country-domain pair, rendered with Recharts `BarChart` in horizontal layout.

**Export:** "下載 PDF 規劃報告" uses a dedicated endpoint `POST /api/v1/planner/export` (not `/reports/generate`, which has an incompatible schema focused on compliance tables). This endpoint accepts the same planner calculation result and renders a planner-specific PDF layout: summary table + Gantt timeline + recommendation.

**Navigation:** Add "時程規劃" link to top navbar (after "市場情報").

---

## 4. Navigation Bar Update

Current: `總覽 | 法規查詢 | 國家比較 | AI 助手 | 報告產生`

After:   `總覽 | 法規查詢 | 國家比較 | 市場情報 | 時程規劃 | AI 助手 | 報告產生`

---

## 5. Architecture

### Backend changes
```
backend/
├── main.py                      MODIFY: +include_router for market + planner
├── app/
│   ├── models/regulation.py     MODIFY: +4 ESG fields (esg_tags as Optional[str])
│   ├── routers/
│   │   ├── compare.py           MODIFY: update _DEFAULT_COUNTRIES to include TWN,VNM
│   │   ├── market.py            NEW: market intelligence endpoint
│   │   └── planner.py           NEW: calculate + export endpoints
│   └── schemas/
│       ├── regulation.py        MODIFY: +ESG fields in response schema
│       ├── market.py            NEW: MarketIntelligenceResponse
│       └── planner.py           NEW: PlannerRequest / PlannerResponse
├── data/
│   └── market_intelligence.json NEW: static market data
└── scripts/
    └── seed_database.py         MODIFY: +TWN/VNM regulations + ESG fields
```

### Frontend changes
```
frontend/
├── app/
│   ├── market-intelligence/
│   │   └── page.tsx             NEW
│   ├── planner/
│   │   └── page.tsx             NEW
│   ├── regulations/
│   │   ├── page.tsx             MODIFY: ESG filter + TWN/VNM in dropdown
│   │   └── [id]/page.tsx        MODIFY: ESG section
│   └── compare/
│       └── page.tsx             MODIFY: 6-country matrix
├── components/
│   ├── market/
│   │   ├── MarketCards.tsx      NEW
│   │   ├── MarketBarChart.tsx   NEW
│   │   └── MarketLineChart.tsx  NEW
│   └── planner/
│       ├── PlannerWizard.tsx    NEW
│       └── GanttChart.tsx       NEW
├── lib/
│   └── api-client.ts            MODIFY: +market + planner API calls
└── components/layout/
    └── Navbar.tsx               MODIFY: +2 nav items
```

### Dependencies to add
```json
"recharts": "^2.13.0"   // charts for market intelligence + Gantt; pinned to v2 API
```

---

## 6. Implementation Sequence

| Phase | Tasks | Dependency |
|-------|-------|-----------|
| **P1 — Foundation** | TWN/VNM seed data; ESG schema migration; market JSON | None |
| **P2 — Backend APIs** | `market.py` router; `planner.py` router; schema updates | P1 |
| **P3 — Existing Pages** | 6-country compare; regulations ESG filter + badges; nav links | P1, P2 |
| **P4 — New Pages** | `/market-intelligence`; `/planner` wizard + Gantt | P2, P3 |

---

## 7. Out of Scope

- Real-time market data feeds (static JSON is sufficient)
- User accounts / saved plans
- Lab/certification body directory
- Vietnam-specific language (Vietnamese UI) — Chinese/English only
- Mobile-responsive redesign of new pages (use existing responsive patterns)
