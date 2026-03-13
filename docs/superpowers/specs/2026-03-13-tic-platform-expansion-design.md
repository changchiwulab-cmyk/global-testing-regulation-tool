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

### 3.2 ESG / Carbon Compliance Fields

Add 4 optional fields to existing `regulations` table:

```python
carbon_requirement: Optional[str]      # e.g. "供應商需減碳 30% by 2030"
esg_score: Optional[int]               # 1–5 scale (5 = strictest ESG requirements)
renewable_energy_target: Optional[str] # e.g. "100% 再生能源 by 2025"
esg_tags: Optional[list[str]]          # e.g. ["carbon", "waste", "human_rights"]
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
→ { countries: [{ id, name_zh, market_size_usd_b, cagr_pct, year, drivers, challenges }] }
```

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

```
Parallel strategy:
  total_time = MAX(timeline_days per country-domain pair) + 30 days (doc prep overlap)
  total_cost = SUM(avg_cost_usd per country-domain pair)

Sequential strategy:
  total_time = SUM(timeline_days per country-domain pair) × 0.85  (document reuse discount)
  total_cost = SUM(avg_cost_usd per country-domain pair)

Recommendation: parallel if total_time savings > 60 days, else sequential
```

**API endpoint:**
```
POST /api/v1/planner/calculate
Body: { countries: string[], domains: string[] }
→ {
    parallel:   { total_days, total_cost, items: [{country, domain, days, cost}] },
    sequential: { total_days, total_cost, items: [{country, domain, days, cost}] },
    recommended: "parallel" | "sequential",
    savings_days: number
  }
```

**Gantt chart:** Horizontal bar chart per country-domain pair, rendered with Recharts `BarChart` in horizontal layout.

**Export:** "下載 PDF 規劃報告" button reuses existing `/reports/generate` endpoint with `format: "pdf"` and planner-specific data.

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
├── app/
│   ├── models/regulation.py     MODIFY: +4 ESG fields
│   ├── routers/
│   │   ├── market.py            NEW: market intelligence endpoint
│   │   └── planner.py           NEW: timeline calculation endpoint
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
"recharts": "^2.x"   // charts for market intelligence + Gantt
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
