# TIC Platform Expansion — Implementation Plan

> **For agentic workers:** Use `superpowers:subagent-driven-development` to execute this plan.
> Steps use `- [ ]` syntax for progress tracking.

**Goal:** Expand 全球檢測法規工具 with Taiwan/Vietnam markets, ESG compliance fields,
a market intelligence dashboard, and a multi-country certification planner.

**Architecture:**
- Backend: FastAPI + SQLModel on SQLite. ESG columns added to `Regulation` model;
  DB deleted + reseeded (create_all won't ALTER existing tables). Two new routers
  (`market.py`, `planner.py`) registered in `main.py`.
- Frontend: Next.js 16 App Router, TypeScript, Tailwind v4. Two new page routes,
  five new component files. `recharts@^2.13` installed in P4.

**Key patterns:**
- JSON arrays stored as `Optional[str]` JSON-encoded strings in SQLite ORM.
  `_parse_json_field()` in `regulation_service.py` deserialises them.
  New `esg_tags` field follows the same pattern.
- Planner calculations are pure functions → ideal for TDD (tests written first).
- Static JSON for market data: `backend/data/market_intelligence.json` — no DB table.
- Navbar is inline in `frontend/app/layout.tsx` (NAV_ITEMS array); no separate file.

---

## Chunk 1: P1 Foundation

### Task 1 — Add ESG fields to Regulation model, schema, and service

**Files modified:**
- `backend/app/models/regulation.py`
- `backend/app/schemas/regulation.py`
- `backend/app/services/regulation_service.py`
- `backend/app/routers/regulations.py`

- [ ] **1.1** In `backend/app/models/regulation.py`, add 4 fields after `industry_tags`:

```python
carbon_requirement: Optional[str] = Field(default=None)
esg_score: Optional[int] = Field(default=None)
renewable_energy_target: Optional[str] = Field(default=None)
esg_tags: Optional[str] = Field(default=None)  # JSON-encoded list[str]
```

- [ ] **1.2** In `backend/app/schemas/regulation.py`, add to `RegulationSummary`:

```python
esg_score: Optional[int] = None
```

  Add to `RegulationDetail`:

```python
carbon_requirement: Optional[str] = None
esg_score: Optional[int] = None
renewable_energy_target: Optional[str] = None
esg_tags: list[str] = []
```

- [ ] **1.3** In `backend/app/services/regulation_service.py`, update `_to_summary()`:

```python
esg_score=reg.esg_score,
```

  Update `_to_detail()`:

```python
carbon_requirement=reg.carbon_requirement,
esg_score=reg.esg_score,
renewable_energy_target=reg.renewable_energy_target,
esg_tags=_parse_json_field(reg.esg_tags),
```

- [ ] **1.4** In `search_regulations()` signature, add `esg_only: Optional[bool] = None`.
  Add filter after the mandatory filter block:

```python
if esg_only:
    query = query.where(Regulation.esg_score >= 3)
```

- [ ] **1.5** In `backend/app/routers/regulations.py`, add query param:

```python
esg_only: Optional[bool] = Query(None, description="ESG score >= 3 only"),
```

  Pass it to `search_regulations(...)`.

- [ ] **1.6** Delete old DB (new columns cannot be added via create_all):

```bash
rm -f backend/data/regulations.db
```

- [ ] **1.7** Commit:

```bash
git add backend/app/models/regulation.py backend/app/schemas/regulation.py \
  backend/app/services/regulation_service.py backend/app/routers/regulations.py
git commit -m "feat(p1): add ESG fields to Regulation model, schema, service, router"
```


---

### Task 2 — Create Taiwan (TWN) seed data

**File created:** `backend/data/seed/twn_regulations.json`

- [ ] **2.1** Create the file with the following content:

```json
{
  "country": {
    "id": "TWN", "name_en": "Taiwan", "name_zh": "台灣",
    "flag_emoji": "🇹🇼", "region": "Asia-Pacific", "currency": "TWD"
  },
  "regulations": [
    {
      "title_en": "BSMI Product Certification Mark",
      "title_zh": "BSMI 商品檢驗標誌",
      "regulation_code": "BSMI-CNS", "certification_code": "BSMI",
      "domain_code": "PRODUCT_SAFETY", "mandatory": true, "status": "active",
      "summary_en": "Taiwan Bureau of Standards product safety certification for regulated categories.",
      "summary_zh": "台灣標準檢驗局針對受管制商品類別所要求的產品安全認證。",
      "requirements_en": "Products must pass CNS standards testing at BSMI-recognized labs.",
      "requirements_zh": "產品須通過 BSMI 認可實驗室的 CNS 標準測試。",
      "testing_procedure": "Application → Lab testing (CNS) → BSMI review → Certificate",
      "typical_timeline_days": 60, "estimated_cost_usd": 2500,
      "renewal_period_months": 36,
      "issuing_body": "BSMI (Bureau of Standards, Metrology and Inspection)",
      "official_url": "https://www.bsmi.gov.tw",
      "required_documents": ["product samples","technical documentation","test reports","application form"],
      "non_compliance_penalty": "Market recall; fines up to NT$1,500,000",
      "data_source": "BSMI official guidelines",
      "esg_score": 2, "esg_tags": ["product-safety","standards"]
    },
    {
      "title_en": "TFDA Medical Device License",
      "title_zh": "TFDA 醫療器材許可證",
      "regulation_code": "TFDA-MD", "certification_code": "TFDA",
      "domain_code": "FOOD_MEDICAL", "mandatory": true, "status": "active",
      "summary_en": "Taiwan FDA license required for medical devices sold in Taiwan.",
      "summary_zh": "在台灣銷售醫療器材需取得衛生福利部食品藥物管理署許可證。",
      "requirements_en": "Class I-III classification; clinical data, QMS, and technical file required.",
      "requirements_zh": "依風險等級分類（第一至三類）。需提供臨床資料、品質系統及技術文件。",
      "testing_procedure": "Classification → Dossier → TFDA submission → Review → License",
      "typical_timeline_days": 180, "estimated_cost_usd": 8000,
      "renewal_period_months": 60,
      "issuing_body": "TFDA (Taiwan Food and Drug Administration)",
      "official_url": "https://www.fda.gov.tw",
      "required_documents": ["device description","risk analysis","clinical evidence","QMS certificate","labeling"],
      "non_compliance_penalty": "Market withdrawal; fines up to NT$10,000,000",
      "data_source": "TFDA Medical Device Act",
      "esg_score": 3, "esg_tags": ["medical","patient-safety"]
    },
    {
      "title_en": "EPA Toxic Chemical Substances Control Act",
      "title_zh": "環保署毒化物管理法",
      "regulation_code": "EPA-TCSCA", "certification_code": null,
      "domain_code": "ENV_CHEMICAL", "mandatory": true, "status": "active",
      "summary_en": "Regulation of toxic chemical substances in Taiwan.",
      "summary_zh": "規範台灣境內有毒化學物質的製造、輸入、輸出、販賣及使用。",
      "requirements_en": "Manufacturers and importers of listed chemicals must register and file annual reports.",
      "requirements_zh": "列管化學物質製造商和進口商須登記並提交年度報告。",
      "testing_procedure": "Chemical ID → Classification → Registration → Inspection → Permit",
      "typical_timeline_days": 90, "estimated_cost_usd": 3000,
      "renewal_period_months": 12,
      "issuing_body": "Taiwan EPA (Environmental Protection Administration)",
      "official_url": "https://www.epa.gov.tw",
      "required_documents": ["chemical data sheet","usage plan","emergency response plan","site layout"],
      "non_compliance_penalty": "Fines up to NT$5,000,000; possible criminal liability",
      "data_source": "Taiwan EPA TCSCA",
      "esg_score": 5,
      "carbon_requirement": "須符合台灣2050淨零排放路徑中的化學品管制要求",
      "esg_tags": ["chemical","environment","toxic"]
    },
    {
      "title_en": "TAF Laboratory Accreditation (ISO 17025)",
      "title_zh": "TAF 實驗室認證",
      "regulation_code": "TAF-ISO17025", "certification_code": "TAF",
      "domain_code": "PRODUCT_SAFETY", "mandatory": false, "status": "active",
      "summary_en": "Taiwan Accreditation Foundation accreditation for testing labs under ISO 17025.",
      "summary_zh": "台灣認證基金會依據 ISO/IEC 17025 對測試實驗室進行認證。",
      "requirements_en": "Lab must demonstrate technical competence and QMS per ISO 17025.",
      "requirements_zh": "實驗室須展示技術能力，並依 ISO 17025 實施品質管理系統。",
      "testing_procedure": "Application → Document review → On-site → Proficiency testing → Decision",
      "typical_timeline_days": 120, "estimated_cost_usd": 5000,
      "renewal_period_months": 24,
      "issuing_body": "TAF (Taiwan Accreditation Foundation)",
      "official_url": "https://www.taf.org.tw",
      "required_documents": ["quality manual","lab scope","personnel records","equipment calibration"],
      "non_compliance_penalty": "Suspension or withdrawal of accreditation",
      "data_source": "TAF accreditation procedures",
      "esg_score": 2, "esg_tags": ["testing","quality-management"]
    },
    {
      "title_en": "Taiwan Company Registration",
      "title_zh": "台灣公司設立登記",
      "regulation_code": "MOE-COMPANY", "certification_code": null,
      "domain_code": "COMPANY_REG", "mandatory": true, "status": "active",
      "summary_en": "Registration with MOEA for legal operation in Taiwan.",
      "summary_zh": "向經濟部登記設立公司，以在台灣合法營運。",
      "requirements_en": "Foreign companies may establish branch, subsidiary, or representative office.",
      "requirements_zh": "外國公司可設立分公司、子公司或代表辦事處。須符合最低資本額要求。",
      "testing_procedure": "Name reservation → Capital injection → Notarization → MOEA application → Tax registration",
      "typical_timeline_days": 30, "estimated_cost_usd": 1500,
      "renewal_period_months": null,
      "issuing_body": "MOEA (Ministry of Economic Affairs)",
      "official_url": "https://gcis.nat.gov.tw",
      "required_documents": ["articles of incorporation","shareholder list","capital proof","director ID","address proof"],
      "non_compliance_penalty": "Business closure order",
      "data_source": "Taiwan Company Act",
      "esg_score": 1, "esg_tags": []
    }
  ]
}
```

- [ ] **2.2** Verify valid JSON:

```bash
python3 -c "import json; json.load(open('backend/data/seed/twn_regulations.json')); print('OK')"
```

- [ ] **2.3** Commit:

```bash
git add backend/data/seed/twn_regulations.json
git commit -m "feat(p1): add Taiwan (TWN) seed regulations with ESG fields"
```


---

### Task 3 — Create Vietnam (VNM) seed data

**File created:** `backend/data/seed/vnm_regulations.json`

- [ ] **3.1** Create the file with the following content:

```json
{
  "country": {
    "id": "VNM", "name_en": "Vietnam", "name_zh": "越南",
    "flag_emoji": "🇻🇳", "region": "Southeast Asia", "currency": "VND"
  },
  "regulations": [
    {
      "title_en": "QUATEST / CR Mandatory Certification",
      "title_zh": "QUATEST / CR 強制認證",
      "regulation_code": "MOST-CR", "certification_code": "CR",
      "domain_code": "PRODUCT_SAFETY", "mandatory": true, "status": "active",
      "summary_en": "Vietnam mandatory CR mark for regulated product categories under MOST.",
      "summary_zh": "越南科技部針對受管制商品類別要求強制認證（CR 標誌）。",
      "requirements_en": "Electrical, toys, helmets etc. must obtain CR certification via QUATEST or accredited lab.",
      "requirements_zh": "受管制類別產品須通過 QUATEST 或認可實驗室取得 CR 認證。",
      "testing_procedure": "Lab testing → Docs → MOST application → Certificate → CR mark",
      "typical_timeline_days": 75, "estimated_cost_usd": 2000,
      "renewal_period_months": 36,
      "issuing_body": "MOST (Ministry of Science and Technology) / QUATEST",
      "official_url": "https://www.most.gov.vn",
      "required_documents": ["test reports","technical documentation","product samples","factory audit"],
      "non_compliance_penalty": "Market recall; fines up to VND 100,000,000",
      "data_source": "Vietnam MOST CR certification guidelines",
      "esg_score": 2, "esg_tags": ["product-safety","standards"]
    },
    {
      "title_en": "MOH Medical Device Registration",
      "title_zh": "MOH 醫療器材登記",
      "regulation_code": "MOH-MD", "certification_code": "MOH-MD",
      "domain_code": "FOOD_MEDICAL", "mandatory": true, "status": "active",
      "summary_en": "Vietnam MOH registration for medical devices imported or manufactured in Vietnam.",
      "summary_zh": "在越南進口或製造醫療器材需取得衛生部登記許可。",
      "requirements_en": "Risk-based classification A/B/C/D; foreign manufacturers need authorised local importer.",
      "requirements_zh": "依風險分類（A/B/C/D）。境外製造商需指定授權當地進口商。",
      "testing_procedure": "Classification → Local importer → Dossier → MOH submission → Review → Certificate",
      "typical_timeline_days": 270, "estimated_cost_usd": 6000,
      "renewal_period_months": 60,
      "issuing_body": "Vietnam MOH / Drug Administration of Vietnam (DAV)",
      "official_url": "https://www.moh.gov.vn",
      "required_documents": ["CE/FDA certificate","free sale certificate","ISO 13485","technical docs","importer agreement"],
      "non_compliance_penalty": "Import ban; fines up to VND 200,000,000",
      "data_source": "Vietnam MOH Circular 05/2022",
      "esg_score": 3, "esg_tags": ["medical","patient-safety"]
    },
    {
      "title_en": "MONRE Environmental Impact Assessment",
      "title_zh": "MONRE 環境影響評估",
      "regulation_code": "MONRE-EIA", "certification_code": null,
      "domain_code": "ENV_CHEMICAL", "mandatory": true, "status": "active",
      "summary_en": "EIA required for manufacturing facilities above threshold size.",
      "summary_zh": "越南超過門檻規模的製造設施需進行環境影響評估。",
      "requirements_en": "Significant-impact projects require MONRE-approved EIA before construction.",
      "requirements_zh": "對環境有重大影響的項目在施工前需獲得 MONRE 批准的 EIA。",
      "testing_procedure": "Scoping → Baseline → Impact prediction → Mitigation → Report → MONRE review → Approval",
      "typical_timeline_days": 120, "estimated_cost_usd": 15000,
      "renewal_period_months": 60,
      "issuing_body": "MONRE (Ministry of Natural Resources and Environment)",
      "official_url": "https://www.monre.gov.vn",
      "required_documents": ["project description","baseline data","impact assessment","mitigation plan","public consultation"],
      "non_compliance_penalty": "Project suspension; fines up to VND 2,000,000,000",
      "data_source": "Vietnam Environmental Protection Law 2020",
      "esg_score": 5,
      "carbon_requirement": "EIA phải đánh giá tác động khí hậu và lộ trình giảm phát thải",
      "renewable_energy_target": "Ưu tiên sử dụng năng lượng tái tạo trong thiết kế dự án",
      "esg_tags": ["environment","climate","impact-assessment"]
    },
    {
      "title_en": "DOIT Factory Establishment Permit",
      "title_zh": "DOIT 工廠設立許可",
      "regulation_code": "DOIT-FACTORY", "certification_code": null,
      "domain_code": "COMPANY_REG", "mandatory": true, "status": "active",
      "summary_en": "Factory establishment license from provincial DOIT for manufacturing operations.",
      "summary_zh": "製造業務需取得省級工業和貿易廳（DOIT）核發的工廠設立許可。",
      "requirements_en": "Manufacturing enterprises need provincial DOIT approval; land use, fire safety, env clearance required.",
      "requirements_zh": "製造企業須取得省級 DOIT 的批准。需具備土地使用權、消防安全及環境許可。",
      "testing_procedure": "Site → Land rights → Fire safety → Env clearance → DOIT application → License",
      "typical_timeline_days": 90, "estimated_cost_usd": 3000,
      "renewal_period_months": 60,
      "issuing_body": "DOIT (Provincial Department of Industry and Trade)",
      "official_url": "https://www.moit.gov.vn",
      "required_documents": ["investment certificate","land use right","fire safety approval","environmental permit"],
      "non_compliance_penalty": "Factory closure; fines up to VND 500,000,000",
      "data_source": "Vietnam Investment Law 2020",
      "esg_score": 3, "esg_tags": ["manufacturing","land-use"]
    },
    {
      "title_en": "Enterprise Law Company Registration",
      "title_zh": "越南企業法公司設立",
      "regulation_code": "MPI-ENTERPRISE", "certification_code": null,
      "domain_code": "COMPANY_REG", "mandatory": true, "status": "active",
      "summary_en": "Legal entity registration under Vietnam Enterprise Law — first step before operations.",
      "summary_zh": "依越南企業法進行法人登記，是所有商業活動的第一步。",
      "requirements_en": "Foreign investors: first obtain IRC, then BRC from MPI/DPI.",
      "requirements_zh": "外國投資者須先取得投資登記證（IRC），再申請企業登記證（BRC）。",
      "testing_procedure": "IRC application → Approval → BRC application → Certificate → Tax code → Seal",
      "typical_timeline_days": 45, "estimated_cost_usd": 2000,
      "renewal_period_months": null,
      "issuing_body": "MPI / DPI (Ministry/Department of Planning and Investment)",
      "official_url": "https://www.mpi.gov.vn",
      "required_documents": ["investor ID","investment proposal","financial capacity proof","office lease"],
      "non_compliance_penalty": "Business closure order",
      "data_source": "Vietnam Enterprise Law 2020",
      "esg_score": 1, "esg_tags": []
    }
  ]
}
```

- [ ] **3.2** Verify valid JSON:

```bash
python3 -c "import json; json.load(open('backend/data/seed/vnm_regulations.json')); print('OK')"
```

- [ ] **3.3** Commit:

```bash
git add backend/data/seed/vnm_regulations.json
git commit -m "feat(p1): add Vietnam (VNM) seed regulations with ESG fields"
```


---

### Task 4 — Update seed script, create market_intelligence.json, rebuild DB

**Files modified/created:**
- `backend/scripts/seed_database.py`
- `backend/data/market_intelligence.json`

- [ ] **4.1** In `backend/scripts/seed_database.py`, extend `SEED_FILES` to include TWN and VNM.
  Use **bare filenames** (the script prepends `SEED_DIR /` automatically):

```python
SEED_FILES = [
    "usa_regulations.json",
    "eu_regulations.json",
    "jpn_regulations.json",
    "chn_regulations.json",
    "twn_regulations.json",  # NEW
    "vnm_regulations.json",  # NEW
]
```

  Also extend `COUNTRIES` to include TWN and VNM entries (find the existing hardcoded list and append):

```python
{"id": "TWN", "name_en": "Taiwan",  "name_zh": "台灣", "flag_emoji": "🇹🇼"},
{"id": "VNM", "name_en": "Vietnam", "name_zh": "越南", "flag_emoji": "🇻🇳"},
```

- [ ] **4.2** The TWN/VNM seed files use a **wrapper format** (`{"country":{...},"regulations":[...]}`),
  but the existing files are **flat lists** (`[{...},{...}]`). Update the per-file loading loop to handle both.
  Also `import json` at the top if not already present, and JSON-encode `esg_tags` (it's a list in JSON
  but stored as `Optional[str]` in SQLite).

  Replace the existing `data = json.load(f)` + `for item in data:` block with:

```python
import json  # ensure this is at the top of the script

# inside the per-file loop (after `with open(SEED_DIR / filename) as f: data = json.load(f)`):
if isinstance(data, dict):
    # wrapper format: {"country": {...}, "regulations": [...]}
    regs_list = data.get("regulations", [])
else:
    # flat list format (existing USA/EU/JPN/CHN files)
    regs_list = data

for item in regs_list:
    item["esg_tags"] = json.dumps(item.get("esg_tags") or [])
    reg = Regulation(**item)
    session.add(reg)
```

  Note: `item.get("esg_tags") or []` safely handles both missing keys and explicit `null` values.

- [ ] **4.3** Create `backend/data/market_intelligence.json`:

```json
{
  "countries": [
    {
      "id": "USA", "name_zh": "美國",
      "market_size_usd_b": 12.5, "cagr_pct": 5.2, "year": 2025,
      "drivers": ["FDA regulatory expansion","advanced manufacturing growth","ESG compliance demand"],
      "challenges": ["High certification costs","Complex multi-agency requirements","Long approval timelines"],
      "opportunities": ["Digital health device certification","Green chemistry compliance","Supply chain audit services"]
    },
    {
      "id": "EU", "name_zh": "歐盟",
      "market_size_usd_b": 10.8, "cagr_pct": 6.1, "year": 2025,
      "drivers": ["CBAM carbon border tax","New EU MDR/IVDR requirements","Green Deal compliance"],
      "challenges": ["Notified Body capacity shortage","MDR transition backlog","Multiple national requirements"],
      "opportunities": ["CBAM verification services","MDR transition consulting","ESG reporting assurance"]
    },
    {
      "id": "JPN", "name_zh": "日本",
      "market_size_usd_b": 4.2, "cagr_pct": 3.1, "year": 2025,
      "drivers": ["Semiconductor supply chain audits","ESG investment screening","Carbon neutrality 2050"],
      "challenges": ["Language barrier for foreign entrants","Domestic lab preference","Complex JIS standards"],
      "opportunities": ["Green hydrogen certification","EV battery testing","Cybersecurity certification"]
    },
    {
      "id": "CHN", "name_zh": "中國",
      "market_size_usd_b": 7.3, "cagr_pct": 8.4, "year": 2025,
      "drivers": ["CCC expansion to new categories","Dual Carbon policy (2030/2060)","NEV boom"],
      "challenges": ["Foreign lab access restrictions","Rapidly changing regulations","Geopolitical uncertainty"],
      "opportunities": ["NEV battery and charging certification","Carbon verification","Cross-border e-commerce compliance"]
    },
    {
      "id": "TWN", "name_zh": "台灣",
      "market_size_usd_b": 2.508, "cagr_pct": 5.6, "year": 2025,
      "drivers": ["Semiconductor supply chain quality","ESG mandates for listed companies","BSMI standard updates"],
      "challenges": ["Small domestic market","Talent shortage in specialized testing","High lab investment costs"],
      "opportunities": ["Semiconductor/IC testing hub for Asia","ESG assurance for Taiwan-listed companies","Regional gateway for SEA entry"]
    },
    {
      "id": "VNM", "name_zh": "越南",
      "market_size_usd_b": 0.85, "cagr_pct": 12.3, "year": 2025,
      "drivers": ["China+1 manufacturing shift","FTA compliance (EVFTA, RCEP, CPTPP)","FDI surge"],
      "challenges": ["Limited accredited lab capacity","Evolving regulatory framework","Infrastructure gaps outside cities"],
      "opportunities": ["Factory audit services for relocated manufacturers","FTA origin verification","Environmental compliance for export manufacturers"]
    }
  ]
}
```

- [ ] **4.4** Rebuild the database from scratch:

```bash
cd backend && python3 scripts/seed_database.py
```

  Expected: No errors; seeding progress printed for all 6 countries.

- [ ] **4.5** Verify ESG columns exist and TWN/VNM data loaded:

```bash
python3 -c "
import sqlite3, json
conn = sqlite3.connect('backend/data/regulations.db')
cols = [r[1] for r in conn.execute('PRAGMA table_info(regulation)').fetchall()]
esg_cols = [c for c in cols if c in ('esg_score','esg_tags','carbon_requirement','renewable_energy_target')]
print('ESG cols:', esg_cols)
for code in ('TWN','VNM'):
    n = conn.execute('SELECT COUNT(*) FROM regulation WHERE country_id=?',(code,)).fetchone()[0]
    print(f'{code}: {n} regulations')
conn.close()
"
```

  Expected: 4 ESG cols listed; `TWN: 5 regulations`; `VNM: 5 regulations`.

- [ ] **4.6** Commit:

```bash
git add backend/scripts/seed_database.py backend/data/market_intelligence.json
git commit -m "feat(p1): update seed script for TWN/VNM, add market_intelligence.json"
```

---

## Chunk 2: P2 Backend APIs

### Task 5 — Planner service unit tests (TDD — write tests FIRST)

**File created:** `backend/tests/test_planner_service.py`
(Also create `backend/tests/__init__.py` if it doesn't exist.)

- [ ] **5.1** Create `backend/tests/__init__.py` (empty):

```bash
mkdir -p backend/tests && touch backend/tests/__init__.py
```

- [ ] **5.2** Create `backend/tests/test_planner_service.py`:

```python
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
```

- [ ] **5.3** Run tests — they must ALL FAIL (no implementation yet):

```bash
cd backend && python3 -m pytest tests/test_planner_service.py -v 2>&1 | head -30
```

  Expected: `ModuleNotFoundError` or `ImportError` — correct, service doesn't exist yet.

- [ ] **5.4** Commit tests:

```bash
git add backend/tests/
git commit -m "test(p2): TDD — planner service unit tests (red phase)"
```


---

### Task 6 — Implement planner service (green phase)

**File created:** `backend/app/services/planner_service.py`

- [ ] **6.1** Create `backend/app/services/planner_service.py`:

```python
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
```

- [ ] **6.2** Run tests — all 9 must PASS:

```bash
cd backend && python3 -m pytest tests/test_planner_service.py -v
```

  Expected: `9 passed`.

- [ ] **6.3** Commit:

```bash
git add backend/app/services/planner_service.py
git commit -m "feat(p2): implement planner service — all 9 unit tests pass (green)"
```

---

### Task 7 — Market intelligence schema and router

**Files created:**
- `backend/app/schemas/market.py`
- `backend/app/routers/market.py`

- [ ] **7.1** Create `backend/app/schemas/market.py`:

```python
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
```

- [ ] **7.2** Create `backend/app/routers/market.py`:

```python
import json
from pathlib import Path
from fastapi import APIRouter

router = APIRouter(prefix="/market", tags=["market"])

_DATA_PATH = Path(__file__).parent.parent.parent / "data" / "market_intelligence.json"


@router.get("/intelligence")
def get_market_intelligence():
    """Return market intelligence data for all 6 supported countries."""
    return json.loads(_DATA_PATH.read_text(encoding="utf-8"))
```

- [ ] **7.3** Commit:

```bash
git add backend/app/schemas/market.py backend/app/routers/market.py
git commit -m "feat(p2): add market intelligence schema and router"
```


---

### Task 8 — Planner schema and router

**Files created:**
- `backend/app/schemas/planner.py`
- `backend/app/routers/planner.py`

- [ ] **8.1** Create `backend/app/schemas/planner.py`:

```python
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
```

- [ ] **8.2** Create `backend/app/routers/planner.py`:

```python
from io import BytesIO
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlmodel import Session, select

from ..database import get_session
from ..models.regulation import Regulation
from ..schemas.planner import PlannerRequest, PlannerResponse, PlannerStrategy, PlannerItem
from ..services.planner_service import (
    aggregate_pairs, calculate_parallel, calculate_sequential, make_recommendation,
)

router = APIRouter(prefix="/planner", tags=["planner"])

_VALID_COUNTRIES = {"USA", "EU", "JPN", "CHN", "TWN", "VNM"}
_VALID_DOMAINS   = {"PRODUCT_SAFETY", "FOOD_MEDICAL", "ENV_CHEMICAL", "COMPANY_REG"}


@router.post("/calculate", response_model=PlannerResponse)
def calculate_plan(req: PlannerRequest, session: Session = Depends(get_session)):
    if not req.countries or not req.domains:
        raise HTTPException(400, "countries and domains must not be empty")
    bad_c = set(req.countries) - _VALID_COUNTRIES
    bad_d = set(req.domains)   - _VALID_DOMAINS
    if bad_c or bad_d:
        raise HTTPException(422, f"Unknown codes: countries={bad_c}, domains={bad_d}")

    stmt = select(Regulation).where(
        Regulation.country_id.in_(req.countries),
        Regulation.domain_code.in_(req.domains),
    )
    regs = session.exec(stmt).all()
    if not regs:
        raise HTTPException(404, "No regulations found for selected combinations")

    rows = [
        {
            "country_id":             r.country_id,
            "domain_code":            r.domain_code,
            "typical_timeline_days":  r.typical_timeline_days,
            "estimated_cost_usd":     r.estimated_cost_usd,
        }
        for r in regs
    ]
    pairs      = aggregate_pairs(rows)
    parallel   = calculate_parallel(pairs)
    sequential = calculate_sequential(pairs)
    recommended, savings = make_recommendation(parallel["total_days"], sequential["total_days"])

    def _to_strategy(d: dict) -> PlannerStrategy:
        return PlannerStrategy(
            total_days=d["total_days"],
            total_cost=d["total_cost"],
            items=[PlannerItem(**i) for i in d["items"]],
        )

    return PlannerResponse(
        parallel=_to_strategy(parallel),
        sequential=_to_strategy(sequential),
        recommended=recommended,
        savings_days=savings,
    )


@router.post("/export")
def export_plan(req: PlannerResponse):
    """Generate a PDF summary report for the planner result."""
    from reportlab.lib.pagesizes import A4
    from reportlab.lib import colors
    from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
    from reportlab.lib.styles import getSampleStyleSheet

    # CJK FONTS: Register a CID font so Chinese characters render correctly.
    # Default Helvetica will show blank boxes for Chinese text.
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.cidfonts import UnicodeCIDFont
    pdfmetrics.registerFont(UnicodeCIDFont('STSong-Light'))

    buf = BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4)
    styles = getSampleStyleSheet()
    # Override Title/Normal styles to use CJK font
    styles["Title"].fontName = "STSong-Light"
    styles["Normal"].fontName = "STSong-Light"
    elems = []

    elems.append(Paragraph("多國認證時程規劃報告", styles["Title"]))
    elems.append(Spacer(1, 12))

    data = [["策略", "總天數", "總費用 (USD)", "建議"]]
    data.append(["平行",      f"{req.parallel.total_days:.0f}",
                 f"${req.parallel.total_cost:,.0f}",   "✓" if req.recommended == "parallel"   else ""])
    data.append(["序列 ×0.85", f"{req.sequential.total_days:.0f}",
                 f"${req.sequential.total_cost:,.0f}", "✓" if req.recommended == "sequential" else ""])

    t = Table(data)
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0f4c81")),
        ("TEXTCOLOR",  (0, 0), (-1, 0), colors.whitesmoke),
        ("GRID",       (0, 0), (-1, -1), 1, colors.black),
        ("FONTSIZE",   (0, 0), (-1, -1), 10),
    ]))
    elems.append(t)
    elems.append(Spacer(1, 12))
    elems.append(Paragraph(
        f"建議策略: {req.recommended} | 節省天數: {req.savings_days:.0f} 天",
        styles["Normal"],
    ))

    doc.build(elems)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=planner-report.pdf"},
    )
```

- [ ] **8.3** Commit:

```bash
git add backend/app/schemas/planner.py backend/app/routers/planner.py
git commit -m "feat(p2): add planner schema and router (/calculate + /export)"
```

---

### Task 9 — Register new routers; update compare defaults

**Files modified:**
- `backend/main.py`
- `backend/app/routers/compare.py`

- [ ] **9.1** In `backend/main.py`, add after existing router imports:

```python
from app.routers import market, planner
```

  Add after existing `app.include_router(...)` calls:

```python
app.include_router(market.router,   prefix="/api/v1")
app.include_router(planner.router,  prefix="/api/v1")
```

- [ ] **9.2** In `backend/app/routers/compare.py` line 11, expand defaults:

```python
_DEFAULT_COUNTRIES = "USA,EU,JPN,CHN,TWN,VNM"
```

- [ ] **9.3** Start backend and smoke-test the new endpoints:

```bash
# In one terminal: cd backend && uvicorn main:app --reload
curl -s http://localhost:8000/api/v1/market/intelligence | python3 -m json.tool | head -10
curl -s -X POST http://localhost:8000/api/v1/planner/calculate \
  -H "Content-Type: application/json" \
  -d '{"countries":["TWN","VNM"],"domains":["PRODUCT_SAFETY"]}' | python3 -m json.tool
```

  Expected: market endpoint returns JSON with `countries` array (6 items); planner endpoint returns `parallel`, `sequential`, `recommended`, `savings_days`.

- [ ] **9.4** Commit:

```bash
git add backend/main.py backend/app/routers/compare.py
git commit -m "feat(p2): register market + planner routers; expand compare defaults to 6 countries"
```


---

## Chunk 3: P3 Existing Pages

### Task 10 — Update frontend TypeScript types

**File modified:** `frontend/lib/types.ts`

- [ ] **10.1** Add ESG fields to `RegulationSummary`:

```typescript
esg_score?: number | null;
```

- [ ] **10.2** Add ESG fields to `RegulationDetail`:

```typescript
carbon_requirement?: string | null;
esg_score?: number | null;
renewable_energy_target?: string | null;
esg_tags?: string[];
```

- [ ] **10.3** Add `esg_only` to `RegulationFilters`:

```typescript
esg_only?: boolean;
```

- [ ] **10.4** Append new types at the bottom of the file:

```typescript
// Market Intelligence
export interface MarketCountry {
  id: string;
  name_zh: string;
  market_size_usd_b: number;
  cagr_pct: number;
  year: number;
  drivers: string[];
  challenges: string[];
  opportunities: string[];
}
export interface MarketIntelligenceResponse {
  countries: MarketCountry[];
}

// Planner
export interface PlannerItem {
  country: string;
  domain: string;
  days: number;
  cost: number;
}
export interface PlannerStrategy {
  total_days: number;
  total_cost: number;
  items: PlannerItem[];
}
export interface PlannerRequest {
  countries: string[];
  domains: string[];
}
export interface PlannerResponse {
  parallel: PlannerStrategy;
  sequential: PlannerStrategy;
  recommended: 'parallel' | 'sequential';
  savings_days: number;
}
```

- [ ] **10.5** Commit:

```bash
git add frontend/lib/types.ts
git commit -m "feat(p3): add ESG, MarketIntelligence, and Planner TypeScript types"
```

---

### Task 11 — Update API client

**File modified:** `frontend/lib/api-client.ts`

- [ ] **11.1** Add three new functions to `frontend/lib/api-client.ts`:

```typescript
export async function fetchMarketIntelligence(): Promise<MarketIntelligenceResponse> {
  return get<MarketIntelligenceResponse>('/market/intelligence');
}

export async function calculatePlan(req: PlannerRequest): Promise<PlannerResponse> {
  return post<PlannerResponse>('/planner/calculate', req);
}

export const exportPlanUrl = `${API}/planner/export`;
```

  (Add the necessary type imports at the top of the file.)

- [ ] **11.2** Commit:

```bash
git add frontend/lib/api-client.ts
git commit -m "feat(p3): add fetchMarketIntelligence, calculatePlan, exportPlanUrl to API client"
```

---

### Task 12 — Update navigation bar

**File modified:** `frontend/app/layout.tsx`

- [ ] **12.1** In `layout.tsx`, find the `NAV_ITEMS` array and add two new entries:

```typescript
{ href: '/market-intelligence', label: '市場情報' },
{ href: '/planner',             label: '時程規劃' },
```

  (Add after the existing 5 items, bringing the total to 7.)

- [ ] **12.2** Commit:

```bash
git add frontend/app/layout.tsx
git commit -m "feat(p3): add 市場情報 and 時程規劃 to nav"
```

---

### Task 13 — Update CountrySelector and compare page

**Files modified:**
- `frontend/components/compare/CountrySelector.tsx`
- `frontend/app/compare/page.tsx`

- [ ] **13.1** In `CountrySelector.tsx`, add to `ALL_COUNTRIES`:

```typescript
{ id: 'TWN', flag: '🇹🇼', zh: '台灣', en: 'Taiwan' },
{ id: 'VNM', flag: '🇻🇳', zh: '越南', en: 'Vietnam' },
```

- [ ] **13.2** In `frontend/app/compare/page.tsx`, update:

```typescript
const DEFAULT_COUNTRIES = ['USA', 'EU', 'JPN', 'CHN', 'TWN', 'VNM'];
```

- [ ] **13.3** Commit:

```bash
git add frontend/components/compare/CountrySelector.tsx frontend/app/compare/page.tsx
git commit -m "feat(p3): add TWN and VNM to CountrySelector and compare defaults"
```

---

### Task 14 — Update RegulationCard with ESG badge

**File modified:** `frontend/components/regulations/RegulationCard.tsx`

- [ ] **14.1** Add TWN and VNM to `COUNTRY_COLORS`:

```typescript
TWN: 'bg-emerald-600',
VNM: 'bg-red-700',
```

- [ ] **14.2** Add ESG badge logic. After the existing badges/tags section, insert:

```tsx
{r.esg_score != null && r.esg_score >= 3 && (
  <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-800">
    🌱 ESG {r.esg_score}/5
  </span>
)}
```

- [ ] **14.3** Commit:

```bash
git add frontend/components/regulations/RegulationCard.tsx
git commit -m "feat(p3): add TWN/VNM country colors and ESG badge to RegulationCard"
```

---

### Task 15 — Update FilterPanel with ESG checkbox

**File modified:** `frontend/components/regulations/FilterPanel.tsx`

- [ ] **15.1** Add ESG checkbox to the filter form. Inside the filters form, add:

```tsx
<label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
  <input
    type="checkbox"
    checked={searchParams.get("esg_only") === "true"}
    onChange={(e) => update("esg_only", e.target.checked ? "true" : "")}
    className="h-4 w-4 rounded border-slate-300 text-green-600 focus:ring-green-500"
  />
  <span className="flex items-center gap-1">🌱 ESG 合規優先</span>
</label>
```

  Note: `searchParams` and `update` are already defined in `FilterPanel.tsx` via `useSearchParams()` and the internal `update(key, value)` function. No new props needed — FilterPanel manages filter state internally via URL params.

- [ ] **15.2** In `frontend/app/regulations/page.tsx`, pass `esg_only` through to the API call params. Find where `fetchRegulations` is called and ensure `filters.esg_only` is included.

- [ ] **15.3** Commit:

```bash
git add frontend/components/regulations/FilterPanel.tsx frontend/app/regulations/page.tsx
git commit -m "feat(p3): add ESG-only checkbox filter to FilterPanel"
```

---

### Task 16 — Update regulation detail page with ESG section

**File modified:** `frontend/app/regulations/[id]/page.tsx`

- [ ] **16.1** After the "required documents" section, add an ESG information block:

```tsx
{(regulation.esg_score != null || regulation.carbon_requirement || regulation.renewable_energy_target || regulation.esg_tags?.length) && (
  <section className="rounded-xl border border-green-200 bg-green-50 p-6">
    <h2 className="mb-4 text-lg font-semibold text-green-800 flex items-center gap-2">
      🌱 ESG 永續合規資訊
    </h2>
    {regulation.esg_score != null && (
      <div className="mb-3 flex items-center gap-2">
        <span className="text-sm font-medium text-green-700">ESG 評分：</span>
        <span className="text-2xl font-bold text-green-900">{regulation.esg_score}</span>
        <span className="text-sm text-green-600">/ 5</span>
      </div>
    )}
    {regulation.carbon_requirement && (
      <div className="mb-2">
        <span className="text-sm font-medium text-green-700">碳排要求：</span>
        <p className="mt-1 text-sm text-green-900">{regulation.carbon_requirement}</p>
      </div>
    )}
    {regulation.renewable_energy_target && (
      <div className="mb-2">
        <span className="text-sm font-medium text-green-700">再生能源目標：</span>
        <p className="mt-1 text-sm text-green-900">{regulation.renewable_energy_target}</p>
      </div>
    )}
    {regulation.esg_tags && regulation.esg_tags.length > 0 && (
      <div className="flex flex-wrap gap-2 mt-2">
        {regulation.esg_tags.map(tag => (
          <span key={tag} className="rounded-full bg-green-200 px-3 py-1 text-xs text-green-800">
            {tag}
          </span>
        ))}
      </div>
    )}
  </section>
)}
```

- [ ] **16.2** Commit:

```bash
git add frontend/app/regulations/[id]/page.tsx
git commit -m "feat(p3): add ESG section to regulation detail page"
```


---

## Chunk 4: P4 New Pages

### Task 17 — Install recharts

- [ ] **17.1** Install recharts in the frontend:

```bash
cd frontend && npm install recharts@^2.13.0
```

- [ ] **17.2** Verify it appears in `package.json` under `dependencies`.

- [ ] **17.3** Commit:

```bash
git add frontend/package.json frontend/package-lock.json
git commit -m "feat(p4): install recharts v2 for chart components"
```

---

### Task 18 — Market intelligence card components

**File created:** `frontend/components/market/MarketCards.tsx`

- [ ] **18.1** Create `frontend/components/market/MarketCards.tsx`:

```tsx
'use client';
import type { MarketCountry } from '@/lib/types';

const CAGR_COLOR = (v: number) =>
  v >= 10 ? 'text-emerald-600' : v >= 5 ? 'text-blue-600' : 'text-gray-600';

interface Props { countries: MarketCountry[]; onSelect: (id: string) => void; selectedId: string | null; }

export default function MarketCards({ countries, onSelect, selectedId }: Props) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
      {countries.map((c) => (
        <button
          key={c.id}
          onClick={() => onSelect(c.id)}
          className={`rounded-xl border p-4 text-left transition-all hover:shadow-md ${
            selectedId === c.id
              ? 'border-blue-500 bg-blue-50 shadow-md'
              : 'border-gray-200 bg-white hover:border-blue-300'
          }`}
        >
          <div className="mb-1 text-sm font-semibold text-gray-800">{c.name_zh}</div>
          <div className="text-lg font-bold text-gray-900">${c.market_size_usd_b.toFixed(1)}B</div>
          <div className={`text-xs font-medium ${CAGR_COLOR(c.cagr_pct)}`}>
            CAGR {c.cagr_pct}%
          </div>
        </button>
      ))}
    </div>
  );
}
```

- [ ] **18.2** Commit:

```bash
git add frontend/components/market/MarketCards.tsx
git commit -m "feat(p4): add MarketCards component"
```

---

### Task 19 — Market intelligence chart components

**Files created:**
- `frontend/components/market/MarketBarChart.tsx`
- `frontend/components/market/MarketLineChart.tsx`

- [ ] **19.1** Create `frontend/components/market/MarketBarChart.tsx`:

```tsx
'use client';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import type { MarketCountry } from '@/lib/types';

interface Props { countries: MarketCountry[] }

export default function MarketBarChart({ countries }: Props) {
  const data = countries.map((c) => ({
    name: c.name_zh,
    市場規模: parseFloat(c.market_size_usd_b.toFixed(2)),
  }));
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6">
      <h3 className="mb-4 text-sm font-semibold text-gray-700">市場規模比較 (USD Billion)</h3>
      <ResponsiveContainer width="100%" height={240}>
        <BarChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip formatter={(v: number) => [`$${v}B`, '市場規模']} />
          <Bar dataKey="市場規模" fill="#3b82f6" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **19.2** Create `frontend/components/market/MarketLineChart.tsx`:

```tsx
'use client';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import type { MarketCountry } from '@/lib/types';

const COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899'];

interface Props { countries: MarketCountry[] }

export default function MarketLineChart({ countries }: Props) {
  // Project 3-year growth from base year
  const years = [0, 1, 2, 3];
  const data = years.map((offset) => {
    const row: Record<string, number | string> = { year: String(2025 + offset) };
    countries.forEach((c) => {
      row[c.name_zh] = parseFloat((c.market_size_usd_b * Math.pow(1 + c.cagr_pct / 100, offset)).toFixed(3));
    });
    return row;
  });
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6">
      <h3 className="mb-4 text-sm font-semibold text-gray-700">成長趨勢預測 (2025-2028)</h3>
      <ResponsiveContainer width="100%" height={240}>
        <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="year" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip formatter={(v: number) => [`$${v}B`]} />
          <Legend />
          {countries.map((c, i) => (
            <Line key={c.id} type="monotone" dataKey={c.name_zh}
              stroke={COLORS[i % COLORS.length]} strokeWidth={2} dot={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
```

- [ ] **19.3** Commit:

```bash
git add frontend/components/market/MarketBarChart.tsx frontend/components/market/MarketLineChart.tsx
git commit -m "feat(p4): add MarketBarChart and MarketLineChart recharts components"
```

---

### Task 20 — Market detail panel and page

**Files created:**
- `frontend/components/market/MarketDetailPanel.tsx`
- `frontend/app/market-intelligence/page.tsx`

- [ ] **20.1** Create `frontend/components/market/MarketDetailPanel.tsx`:

```tsx
import type { MarketCountry } from '@/lib/types';

const Section = ({ title, items, color }: { title: string; items: string[]; color: string }) => (
  <div>
    <h4 className={`mb-2 text-xs font-semibold uppercase tracking-wide ${color}`}>{title}</h4>
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2 text-sm text-gray-700">
          <span className="mt-0.5 shrink-0">•</span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  </div>
);

export default function MarketDetailPanel({ country }: { country: MarketCountry }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6">
      <h3 className="mb-4 text-lg font-bold text-gray-900">{country.name_zh} — 市場詳情</h3>
      <div className="mb-4 flex gap-6 text-sm">
        <div><span className="text-gray-500">市場規模：</span><strong>${country.market_size_usd_b}B</strong></div>
        <div><span className="text-gray-500">CAGR：</span><strong className="text-blue-600">{country.cagr_pct}%</strong></div>
        <div><span className="text-gray-500">基準年：</span><strong>{country.year}</strong></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Section title="市場驅動因素" items={country.drivers}       color="text-blue-700"  />
        <Section title="市場挑戰"     items={country.challenges}    color="text-amber-700" />
        <Section title="商機"         items={country.opportunities} color="text-emerald-700" />
      </div>
    </div>
  );
}
```

- [ ] **20.2** Create `frontend/app/market-intelligence/page.tsx`:

```tsx
'use client';
import { useEffect, useState } from 'react';
import type { MarketIntelligenceResponse, MarketCountry } from '@/lib/types';
import { fetchMarketIntelligence } from '@/lib/api-client';
import MarketCards       from '@/components/market/MarketCards';
import MarketBarChart    from '@/components/market/MarketBarChart';
import MarketLineChart   from '@/components/market/MarketLineChart';
import MarketDetailPanel from '@/components/market/MarketDetailPanel';

export default function MarketIntelligencePage() {
  const [data,     setData]     = useState<MarketIntelligenceResponse | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [error,    setError]    = useState<string | null>(null);

  useEffect(() => {
    fetchMarketIntelligence()
      .then((d) => { setData(d); setSelected(d.countries[0]?.id ?? null); })
      .catch(() => setError('無法載入市場情報資料'));
  }, []);

  if (error) return <div className="p-8 text-red-600">{error}</div>;
  if (!data)  return <div className="p-8 text-gray-500">載入中…</div>;

  const selectedCountry: MarketCountry | undefined =
    data.countries.find((c) => c.id === selected);

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900">市場情報 📊</h1>
      <p className="text-sm text-gray-500">全球 TIC 市場規模、成長趨勢及商機分析</p>

      <MarketCards
        countries={data.countries}
        onSelect={setSelected}
        selectedId={selected}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <MarketBarChart  countries={data.countries} />
        <MarketLineChart countries={data.countries} />
      </div>

      {selectedCountry && <MarketDetailPanel country={selectedCountry} />}
    </main>
  );
}
```

- [ ] **20.3** Commit:

```bash
git add frontend/components/market/MarketDetailPanel.tsx frontend/app/market-intelligence/page.tsx
git commit -m "feat(p4): add MarketDetailPanel and market-intelligence page"
```


---

### Task 21 — GanttChart and PlannerWizard components

**Files created:**
- `frontend/components/planner/GanttChart.tsx`
- `frontend/components/planner/PlannerWizard.tsx`

- [ ] **21.1** Create `frontend/components/planner/GanttChart.tsx`:

```tsx
'use client';
import type { PlannerResponse, PlannerItem } from '@/lib/types';

const COUNTRY_COLORS: Record<string, string> = {
  USA: '#3b82f6', EU: '#8b5cf6', JPN: '#f59e0b',
  CHN: '#ef4444', TWN: '#10b981', VNM: '#ec4899',
};

interface Props { result: PlannerResponse; strategy: 'parallel' | 'sequential' }

export default function GanttChart({ result, strategy }: Props) {
  const strat   = strategy === 'parallel' ? result.parallel : result.sequential;
  const maxDays = strat.total_days;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-6">
      <h3 className="mb-4 text-sm font-semibold text-gray-700">
        甘特圖 — {strategy === 'parallel' ? '平行' : '序列'} 策略
        <span className="ml-2 text-gray-400">({maxDays.toFixed(0)} 天)</span>
      </h3>
      <div className="space-y-3">
        {strat.items.map((item: PlannerItem) => {
          const barPct = maxDays > 0 ? (item.days / maxDays) * 100 : 0;
          const color  = COUNTRY_COLORS[item.country] ?? '#6b7280';
          return (
            <div key={`${item.country}-${item.domain}`}>
              <div className="mb-1 flex justify-between text-xs text-gray-600">
                <span>{item.country} / {item.domain}</span>
                <span>{item.days} 天 · ${item.cost.toLocaleString()}</span>
              </div>
              <div className="h-5 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${barPct}%`, backgroundColor: color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **21.2** Create `frontend/components/planner/PlannerWizard.tsx`:

```tsx
'use client';
import { useState } from 'react';
import type { PlannerRequest, PlannerResponse } from '@/lib/types';
import { calculatePlan, exportPlanUrl } from '@/lib/api-client';
import GanttChart from './GanttChart';

const COUNTRIES = ['USA', 'EU', 'JPN', 'CHN', 'TWN', 'VNM'];
const DOMAINS   = [
  { code: 'PRODUCT_SAFETY', label: '產品安全' },
  { code: 'FOOD_MEDICAL',   label: '食品/醫療' },
  { code: 'ENV_CHEMICAL',   label: '環境/化學' },
  { code: 'COMPANY_REG',    label: '公司設立' },
];

export default function PlannerWizard() {
  const [countries, setCountries] = useState<string[]>(['TWN', 'VNM']);
  const [domains,   setDomains]   = useState<string[]>(['PRODUCT_SAFETY']);
  const [result,    setResult]    = useState<PlannerResponse | null>(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  const toggle = <T extends string>(
    arr: T[], setArr: (v: T[]) => void, val: T
  ) => setArr(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);

  const handleCalculate = async () => {
    if (!countries.length || !domains.length) {
      setError('請選擇至少一個國家和一個領域');
      return;
    }
    setLoading(true); setError(null);
    try {
      const req: PlannerRequest = { countries, domains };
      setResult(await calculatePlan(req));
    } catch {
      setError('計算失敗，請確認後端服務已啟動');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    if (!result) return;
    const res = await fetch(exportPlanUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(result),
    });
    const blob = await res.blob();
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = 'planner-report.pdf'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Country selection */}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="mb-3 text-sm font-semibold text-gray-700">選擇目標市場</h2>
        <div className="flex flex-wrap gap-2">
          {COUNTRIES.map((c) => (
            <button key={c} onClick={() => toggle(countries, setCountries, c)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                countries.includes(c)
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}>{c}</button>
          ))}
        </div>
      </div>

      {/* Domain selection */}
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="mb-3 text-sm font-semibold text-gray-700">選擇認證領域</h2>
        <div className="flex flex-wrap gap-2">
          {DOMAINS.map(({ code, label }) => (
            <button key={code} onClick={() => toggle(domains, setDomains, code)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                domains.includes(code)
                  ? 'bg-indigo-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}>{label}</button>
          ))}
        </div>
      </div>

      <button onClick={handleCalculate} disabled={loading}
        className="w-full rounded-xl bg-blue-600 py-3 text-white font-semibold hover:bg-blue-700 disabled:opacity-50">
        {loading ? '計算中…' : '計算最佳時程'}
      </button>

      {error && <p className="text-sm text-red-600">{error}</p>}

      {result && (
        <div className="space-y-6">
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { label: '平行 — 總天數', value: `${result.parallel.total_days.toFixed(0)} 天` },
              { label: '平行 — 總費用', value: `$${result.parallel.total_cost.toLocaleString()}` },
              { label: '序列 — 總天數', value: `${result.sequential.total_days.toFixed(0)} 天` },
              { label: '節省天數',       value: `${result.savings_days.toFixed(0)} 天`,       highlight: true },
            ].map(({ label, value, highlight }) => (
              <div key={label} className={`rounded-xl border p-4 ${highlight ? 'border-emerald-300 bg-emerald-50' : 'border-gray-200 bg-white'}`}>
                <div className="text-xs text-gray-500">{label}</div>
                <div className={`text-xl font-bold ${highlight ? 'text-emerald-700' : 'text-gray-900'}`}>{value}</div>
              </div>
            ))}
          </div>

          <div className={`rounded-xl border-2 p-4 text-center font-semibold ${
            result.recommended === 'parallel'
              ? 'border-blue-400 bg-blue-50 text-blue-800'
              : 'border-indigo-400 bg-indigo-50 text-indigo-800'
          }`}>
            建議策略：{result.recommended === 'parallel' ? '⚡ 平行執行' : '📋 序列執行'}
            （節省 {result.savings_days.toFixed(0)} 天）
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <GanttChart result={result} strategy="parallel"   />
            <GanttChart result={result} strategy="sequential" />
          </div>

          <button onClick={handleExport}
            className="flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-6 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50">
            📄 下載 PDF 報告
          </button>
        </div>
      )}
    </div>
  );
}
```

- [ ] **21.3** Commit:

```bash
git add frontend/components/planner/GanttChart.tsx frontend/components/planner/PlannerWizard.tsx
git commit -m "feat(p4): add GanttChart and PlannerWizard components"
```


---

### Task 22 — Planner page and end-to-end verification

**File created:** `frontend/app/planner/page.tsx`

- [ ] **22.1** Create `frontend/app/planner/page.tsx`:

```tsx
import PlannerWizard from '@/components/planner/PlannerWizard';

export const metadata = { title: '時程規劃 | 全球檢測法規工具' };

export default function PlannerPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-bold text-gray-900">多國認證時程規劃 🗓️</h1>
      <p className="mb-8 text-sm text-gray-500">
        選擇目標市場與認證領域，系統自動計算平行 vs 序列執行的最佳時程與費用。
      </p>
      <PlannerWizard />
    </main>
  );
}
```

- [ ] **22.2** Commit:

```bash
git add frontend/app/planner/page.tsx
git commit -m "feat(p4): add planner page"
```

---

### Task 23 — End-to-end smoke test

- [ ] **23.1** Start backend:

```bash
cd backend && uvicorn main:app --reload --port 8000
```

- [ ] **23.2** Start frontend:

```bash
cd frontend && npm run dev
```

- [ ] **23.3** Backend smoke tests:

```bash
# Market intelligence
curl -s http://localhost:8000/api/v1/market/intelligence | python3 -m json.tool | grep '"id"'
# Expected: 6 country IDs: USA, EU, JPN, CHN, TWN, VNM

# Planner calculate
curl -s -X POST http://localhost:8000/api/v1/planner/calculate \
  -H "Content-Type: application/json" \
  -d '{"countries":["TWN","VNM"],"domains":["PRODUCT_SAFETY","COMPANY_REG"]}' \
  | python3 -m json.tool | grep -E '"recommended"|"savings_days"'

# ESG filter
curl -s "http://localhost:8000/api/v1/regulations?esg_only=true" \
  | python3 -m json.tool | grep '"esg_score"' | head -5
# Expected: all scores >= 3

# TWN/VNM in compare
curl -s "http://localhost:8000/api/v1/compare?countries=TWN,VNM&domains=PRODUCT_SAFETY" \
  | python3 -m json.tool | head -20
```

- [ ] **23.4** Frontend smoke tests (open in browser at http://localhost:3000):

  - [ ] Navigate to `/regulations` — verify TWN and VNM regulations appear; ESG badge visible on high-score items.
  - [ ] Tick the "ESG 合規優先" checkbox — list should filter to regulations with score ≥ 3.
  - [ ] Click a TWN or VNM regulation — verify ESG section appears in detail page.
  - [ ] Navigate to `/compare` — TWN and VNM appear in CountrySelector; both selected by default.
  - [ ] Navigate to `/market-intelligence` — 6 country cards render; selecting a card updates detail panel; bar/line charts show all 6 countries.
  - [ ] Navigate to `/planner` — select TWN + VNM + PRODUCT_SAFETY; click Calculate; Gantt charts render; PDF download button works.

- [ ] **23.5** Final commit:

```bash
git add .
git commit -m "feat: TIC platform expansion complete (P1-P4) — TWN/VNM, ESG, market intelligence, planner"
```

---

## Summary of all commits (expected)

| # | Message |
|---|---------|
| 1 | `feat(p1): add ESG fields to Regulation model, schema, service, router` |
| 2 | `feat(p1): add Taiwan (TWN) seed regulations with ESG fields` |
| 3 | `feat(p1): add Vietnam (VNM) seed regulations with ESG fields` |
| 4 | `feat(p1): update seed script for TWN/VNM, add market_intelligence.json` |
| 5 | `test(p2): TDD — planner service unit tests (red phase)` |
| 6 | `feat(p2): implement planner service — all 9 unit tests pass (green)` |
| 7 | `feat(p2): add market intelligence schema and router` |
| 8 | `feat(p2): add planner schema and router (/calculate + /export)` |
| 9 | `feat(p2): register market + planner routers; expand compare defaults` |
| 10 | `feat(p3): add ESG, MarketIntelligence, and Planner TypeScript types` |
| 11 | `feat(p3): add fetchMarketIntelligence, calculatePlan, exportPlanUrl` |
| 12 | `feat(p3): add 市場情報 and 時程規劃 to nav` |
| 13 | `feat(p3): add TWN and VNM to CountrySelector and compare defaults` |
| 14 | `feat(p3): add TWN/VNM country colors and ESG badge to RegulationCard` |
| 15 | `feat(p3): add ESG-only checkbox filter to FilterPanel` |
| 16 | `feat(p3): add ESG section to regulation detail page` |
| 17 | `feat(p4): install recharts v2` |
| 18 | `feat(p4): add MarketCards component` |
| 19 | `feat(p4): add MarketBarChart and MarketLineChart recharts components` |
| 20 | `feat(p4): add MarketDetailPanel and market-intelligence page` |
| 21 | `feat(p4): add GanttChart and PlannerWizard components` |
| 22 | `feat(p4): add planner page` |
| 23 | `feat: TIC platform expansion complete (P1-P4)` |
