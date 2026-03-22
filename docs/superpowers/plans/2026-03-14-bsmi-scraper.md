# BSMI Auto-Scraper Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Scrape all 標準局(BSMI) 商品檢驗法規 (349 regulations across 24 pages), upsert into the existing `regulations` SQLite DB, and schedule automatic re-scraping weekly.

**Architecture:** `httpx` + `BeautifulSoup4` scraper paginates BSMI listing pages → a mapper infers domain codes from Chinese titles and builds DB-ready records → a service upserts into `regulations` and logs results to `scrape_logs` → APScheduler fires weekly at Monday 02:00 → a FastAPI admin router exposes manual-trigger and log endpoints.

**Tech Stack:** Python 3.13, httpx 0.28 (already installed), beautifulsoup4 4.12, apscheduler 3.10, SQLite (existing), FastAPI (existing), SQLModel Session(engine) for DB access

---

## Chunk 1: Dependencies + DB Model

### Task 1: Add Python dependencies

**Files:**
- Modify: `backend/requirements.txt`

- [ ] **Step 1: Add new dependencies**

`httpx==0.28.0` is already in `requirements.txt`. Only add the two new packages.
Open `backend/requirements.txt` and append:
```
beautifulsoup4==4.12.3
apscheduler==3.10.4
```

- [ ] **Step 2: Install into virtualenv**

```bash
cd backend
.venv/bin/pip install beautifulsoup4==4.12.3 apscheduler==3.10.4
```

Expected: both packages install without errors.

- [ ] **Step 3: Verify**

```bash
.venv/bin/python -c "import httpx, bs4, apscheduler; print('OK')"
```

Expected: `OK`

---

### Task 2: Create ScrapeLog DB model

**Files:**
- Create: `backend/app/models/scrape_log.py`
- Modify: `backend/app/models/__init__.py` (export ScrapeLog)
- Modify: `backend/main.py` (add ScrapeLog to model imports so SQLModel registers the table)

> **Why NOT database.py?** `database.py` is a low-level infrastructure module. Adding model imports there creates circular dependencies. The correct pattern (used throughout this codebase) is: import models in `main.py` *before* `create_db_and_tables()` runs, which registers the SQLModel metadata.

- [ ] **Step 1: Write the model**

Create `backend/app/models/scrape_log.py`:
```python
from datetime import datetime
from typing import Optional
from sqlmodel import SQLModel, Field


class ScrapeLog(SQLModel, table=True):
    __tablename__ = "scrape_logs"

    id: Optional[int] = Field(default=None, primary_key=True)
    source: str = Field(nullable=False)          # e.g. "BSMI"
    started_at: datetime = Field(nullable=False)
    finished_at: Optional[datetime] = None
    inserted: int = Field(default=0)
    updated: int = Field(default=0)
    skipped: int = Field(default=0)
    errors: int = Field(default=0)
    status: str = Field(default="running")       # running | success | partial | failed
    error_message: Optional[str] = None
```

- [ ] **Step 2: Export from models package**

In `backend/app/models/__init__.py`, add the ScrapeLog export:
```python
from .country import Country
from .domain import Domain
from .regulation import Regulation
from .query_log import QueryLog
from .scrape_log import ScrapeLog

__all__ = ["Country", "Domain", "Regulation", "QueryLog", "ScrapeLog"]
```

- [ ] **Step 3: Import in main.py**

In `backend/main.py`, update the model import line so SQLModel registers `scrape_logs` before `create_db_and_tables()` runs at startup:
```python
# Before:
from app.models import Country, Domain, Regulation, QueryLog  # noqa: F401

# After:
from app.models import Country, Domain, Regulation, QueryLog, ScrapeLog  # noqa: F401
```

- [ ] **Step 4: Verify table is created**

```bash
cd backend
.venv/bin/python -c "
from app.database import engine
from sqlmodel import SQLModel
from app.models.scrape_log import ScrapeLog
SQLModel.metadata.create_all(engine)
import sqlite3
conn = sqlite3.connect('data/regulations.db')
cur = conn.cursor()
cur.execute(\"SELECT name FROM sqlite_master WHERE name='scrape_logs'\")
print('Table:', cur.fetchone())
conn.close()
"
```

Expected: `Table: ('scrape_logs',)`

- [ ] **Step 5: Commit**

```bash
cd /Users/changchiwu/Documents/全球檢測法法規工具分析
git add backend/requirements.txt \
        backend/app/models/scrape_log.py \
        backend/app/models/__init__.py \
        backend/main.py
git commit -m "feat(scraper): add ScrapeLog model and install bs4/apscheduler"
```

---

## Chunk 2: BSMI Scraper Core

### Task 3: Write failing tests for the scraper

**Files:**
- Create: `backend/tests/test_bsmi_scraper.py`
- Create: `backend/tests/fixtures/bsmi_listing_page.html` (mock HTML)

- [ ] **Step 1: Create mock HTML fixture**

Create `backend/tests/fixtures/bsmi_listing_page.html` with a minimal realistic snippet of the BSMI listing page (copy from: https://www.bsmi.gov.tw/wSite/lp?ctNode=8797&CtUnit=73&BaseDSD=7&mp=1):

```html
<!DOCTYPE html>
<html>
<body>
<table class="list-table">
  <thead><tr><th>標題</th><th>發布/修正日期</th></tr></thead>
  <tbody>
    <tr>
      <td><a href="/wSite/laws/viewLE.jsp?id=abc123">應施檢驗安撫奶嘴夾商品之相關檢驗規定</a></td>
      <td>2026/03/11</td>
    </tr>
    <tr>
      <td><a href="/wSite/laws/review.jsp?lawId=def456">商品檢驗標識使用辦法</a></td>
      <td>2026/01/21</td>
    </tr>
  </tbody>
</table>
<div class="pagination">
  <span>共 349 筆，第 1/24 頁</span>
</div>
</body>
</html>
```

**Note:** The actual HTML structure may differ. When implementing the scraper (Task 4), first fetch a live page, inspect its structure, and update this fixture to match reality.

- [ ] **Step 2: Write tests**

Create `backend/tests/test_bsmi_scraper.py`:
```python
"""Tests for BSMI regulation scraper."""
import pytest
from pathlib import Path
from unittest.mock import AsyncMock, patch
from scripts.scrape.bsmi_scraper import BsmiScraper, ScrapedRegulation


FIXTURE_DIR = Path(__file__).parent / "fixtures"


def load_fixture(name: str) -> str:
    return (FIXTURE_DIR / name).read_text(encoding="utf-8")


class TestParseListingPage:
    def test_extracts_title_and_date(self):
        html = load_fixture("bsmi_listing_page.html")
        scraper = BsmiScraper()
        results = scraper.parse_listing_page(html)
        assert len(results) == 2

    def test_first_result_has_correct_title(self):
        html = load_fixture("bsmi_listing_page.html")
        scraper = BsmiScraper()
        results = scraper.parse_listing_page(html)
        assert results[0].title_zh == "應施檢驗安撫奶嘴夾商品之相關檢驗規定"

    def test_first_result_has_correct_date(self):
        html = load_fixture("bsmi_listing_page.html")
        scraper = BsmiScraper()
        results = scraper.parse_listing_page(html)
        assert results[0].last_verified_date == "2026-03-11"

    def test_viewLE_url_gets_full_url(self):
        html = load_fixture("bsmi_listing_page.html")
        scraper = BsmiScraper()
        results = scraper.parse_listing_page(html)
        assert "viewLE.jsp?id=abc123" in results[0].official_url

    def test_review_url_gets_full_url(self):
        html = load_fixture("bsmi_listing_page.html")
        scraper = BsmiScraper()
        results = scraper.parse_listing_page(html)
        assert "review.jsp?lawId=def456" in results[1].official_url

    def test_regulation_code_derived_from_url_id(self):
        html = load_fixture("bsmi_listing_page.html")
        scraper = BsmiScraper()
        results = scraper.parse_listing_page(html)
        assert results[0].regulation_code == "BSMI-abc123"
        assert results[1].regulation_code == "BSMI-def456"


class TestGetTotalPages:
    def test_extracts_page_count(self):
        html = load_fixture("bsmi_listing_page.html")
        scraper = BsmiScraper()
        assert scraper.get_total_pages(html) == 24


@pytest.mark.asyncio
class TestScrapeAllPages:
    async def test_scrapes_multiple_pages(self):
        """Scraper should request pageNo=1..N and aggregate results."""
        html = load_fixture("bsmi_listing_page.html")
        scraper = BsmiScraper()

        with patch.object(scraper, "_fetch_page", new=AsyncMock(return_value=html)):
            # Override total pages to 2 for speed
            with patch.object(scraper, "get_total_pages", return_value=2):
                results = await scraper.scrape_all()

        assert len(results) == 4  # 2 pages × 2 items per page
```

- [ ] **Step 3: Run tests — expect import failures**

```bash
cd backend
.venv/bin/python -m pytest tests/test_bsmi_scraper.py -v 2>&1 | head -30
```

Expected: `ModuleNotFoundError: No module named 'scripts.scrape.bsmi_scraper'`

---

### Task 4: Implement BsmiScraper

**Files:**
- Create: `backend/scripts/scrape/__init__.py`
- Create: `backend/scripts/scrape/bsmi_scraper.py`

- [ ] **Step 1: Check real BSMI HTML structure**

```bash
cd backend
.venv/bin/python -c "
import httpx, asyncio

async def check():
    async with httpx.AsyncClient(timeout=30, follow_redirects=True) as c:
        r = await c.get('https://www.bsmi.gov.tw/wSite/lp?ctNode=8797&CtUnit=73&BaseDSD=7&mp=1',
                        headers={'User-Agent': 'Mozilla/5.0'})
        print('Status:', r.status_code)
        from bs4 import BeautifulSoup
        soup = BeautifulSoup(r.text, 'html.parser')
        t = soup.find('table') or soup.find('ul', class_=True)
        if t:
            print(t.prettify()[:2000])
        else:
            print(r.text[:3000])

asyncio.run(check())
"
```

**ACTION REQUIRED:** Note the actual HTML structure. Update the fixture in `tests/fixtures/bsmi_listing_page.html` to match the real structure before writing the scraper parser.

- [ ] **Step 2: Create `__init__.py` files**

```bash
touch backend/scripts/__init__.py backend/scripts/scrape/__init__.py
```

- [ ] **Step 3: Implement scraper**

Create `backend/scripts/scrape/bsmi_scraper.py`:
```python
"""BSMI (標準局) regulation listing scraper.

Scrapes: https://www.bsmi.gov.tw/wSite/lp?ctNode=8797&CtUnit=73&BaseDSD=7&mp=1
Total: ~349 regulations across 24 pages (as of 2026-03).
Rate-limit: 0.5 s sleep between requests.
"""
import asyncio
import re
from dataclasses import dataclass
from datetime import date

import httpx
from bs4 import BeautifulSoup

BASE_URL = "https://www.bsmi.gov.tw"
LISTING_URL = BASE_URL + "/wSite/lp?ctNode=8797&CtUnit=73&BaseDSD=7&mp=1"
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (compatible; TIC-Platform-Bot/1.0; "
        "+https://github.com/tic-platform)"
    ),
    "Accept-Language": "zh-TW,zh;q=0.9",
}
DELAY_SECONDS = 0.5  # be polite


@dataclass
class ScrapedRegulation:
    title_zh: str
    regulation_code: str          # e.g. "BSMI-abc123"
    official_url: str
    last_verified_date: str       # ISO "YYYY-MM-DD"
    doc_type: str                 # "viewLE" | "review"
    issuing_body: str = "經濟部標準檢驗局 (BSMI)"
    country_id: str = "TWN"
    status: str = "active"
    mandatory: bool = True
    data_source: str = "BSMI 標準局官網"


class BsmiScraper:
    """Async scraper for BSMI 商品檢驗法規 listing."""

    # --- public interface ---------------------------------------------------

    async def scrape_all(self) -> list[ScrapedRegulation]:
        """Scrape all pages and return aggregated results."""
        first_page = await self._fetch_page(1)
        total_pages = self.get_total_pages(first_page)
        results = self.parse_listing_page(first_page)

        for page_no in range(2, total_pages + 1):
            await asyncio.sleep(DELAY_SECONDS)
            html = await self._fetch_page(page_no)
            results.extend(self.parse_listing_page(html))

        return results

    def parse_listing_page(self, html: str) -> list[ScrapedRegulation]:
        """Parse one listing page → list of ScrapedRegulation."""
        soup = BeautifulSoup(html, "html.parser")
        regs: list[ScrapedRegulation] = []

        # BSMI CMS uses <table class="list-table"> or similar.
        # Rows contain: <td><a href="...">title</a></td> <td>date</td>
        # NOTE: update selector if the real HTML differs (check Task 4 Step 1).
        table = soup.find("table") or soup.find("ul", class_=re.compile(r"list"))
        if not table:
            return regs

        for row in table.find_all("tr"):
            cells = row.find_all("td")
            if len(cells) < 2:
                continue
            link = cells[0].find("a", href=True)
            if not link:
                continue

            title_zh = link.get_text(strip=True)
            href = link["href"]
            full_url = href if href.startswith("http") else BASE_URL + href
            raw_date = cells[-1].get_text(strip=True)

            regs.append(ScrapedRegulation(
                title_zh=title_zh,
                regulation_code=self._extract_code(href),
                official_url=full_url,
                last_verified_date=self._parse_date(raw_date),
                doc_type=self._detect_doc_type(href),
            ))

        return regs

    def get_total_pages(self, html: str) -> int:
        """Extract total page count from pagination text like '共 349 筆，第 1/24 頁'."""
        soup = BeautifulSoup(html, "html.parser")
        for text in soup.stripped_strings:
            m = re.search(r"第\s*\d+\s*/\s*(\d+)\s*頁", text)
            if m:
                return int(m.group(1))
        return 1  # fallback: single page

    # --- private helpers ---------------------------------------------------

    async def _fetch_page(self, page_no: int) -> str:
        """Fetch a single listing page; raises RuntimeError on HTTP/network errors."""
        url = LISTING_URL if page_no == 1 else f"{LISTING_URL}&pageNo={page_no}"
        try:
            async with httpx.AsyncClient(
                timeout=30,
                follow_redirects=True,
                headers=HEADERS,
            ) as client:
                resp = await client.get(url)
                resp.raise_for_status()
                return resp.text
        except httpx.HTTPStatusError as exc:
            raise RuntimeError(
                f"BSMI returned HTTP {exc.response.status_code} for page {page_no}"
            ) from exc
        except httpx.RequestError as exc:
            raise RuntimeError(
                f"Network error fetching BSMI page {page_no}: {exc}"
            ) from exc

    @staticmethod
    def _extract_code(href: str) -> str:
        """Extract unique ID from href and prefix with BSMI-."""
        m = re.search(r"id=([a-zA-Z0-9]+)", href)
        if m:
            return f"BSMI-{m.group(1)}"
        m = re.search(r"lawId=([a-zA-Z0-9]+)", href)
        if m:
            return f"BSMI-{m.group(1)}"
        # Fallback: hash the URL
        return f"BSMI-{abs(hash(href))}"

    @staticmethod
    def _parse_date(raw: str) -> str:
        """Convert 'YYYY/MM/DD' or 'YYYY-MM-DD' to ISO 'YYYY-MM-DD'."""
        clean = raw.strip().replace("/", "-")
        if re.match(r"\d{4}-\d{2}-\d{2}", clean):
            return clean
        return str(date.today())

    @staticmethod
    def _detect_doc_type(href: str) -> str:
        if "viewLE" in href:
            return "viewLE"
        if "review" in href:
            return "review"
        return "unknown"
```

- [ ] **Step 4: Run tests**

```bash
cd backend
.venv/bin/python -m pytest tests/test_bsmi_scraper.py -v
```

Expected: All tests pass.

**If tests fail because parse_listing_page returns 0 results:** The real BSMI HTML uses different selectors. Inspect the output from Step 1, update `parse_listing_page` selectors, and update the fixture HTML to match. Common BSMI CMS patterns:
- `<table id="ltable">` with `<tr>` rows
- `<ul class="ltable">` with `<li>` items
- Look for `<a href="/wSite/laws/...">` inside whatever container

- [ ] **Step 5: Commit**

```bash
cd /Users/changchiwu/Documents/全球檢測法法規工具分析
git add backend/scripts/__init__.py backend/scripts/scrape/__init__.py \
        backend/scripts/scrape/bsmi_scraper.py \
        backend/tests/test_bsmi_scraper.py \
        backend/tests/fixtures/bsmi_listing_page.html
git commit -m "feat(scraper): implement BsmiScraper with pagination, HTML parsing, HTTP error handling"
```

---

## Chunk 3: Domain Mapper + Scrape Service

### Task 5: Domain mapper

**Files:**
- Create: `backend/scripts/scrape/bsmi_mapper.py`
- Create: `backend/tests/test_bsmi_mapper.py`

- [ ] **Step 1: Write failing tests**

Create `backend/tests/test_bsmi_mapper.py`:
```python
"""Tests for BSMI → DB schema mapper."""
from scripts.scrape.bsmi_mapper import infer_domain_code, map_to_db_record
from scripts.scrape.bsmi_scraper import ScrapedRegulation


def make_reg(**kwargs) -> ScrapedRegulation:
    defaults = dict(
        title_zh="商品測試",
        regulation_code="BSMI-abc",
        official_url="https://www.bsmi.gov.tw/test",
        last_verified_date="2026-01-01",
        doc_type="viewLE",
    )
    defaults.update(kwargs)
    return ScrapedRegulation(**defaults)


class TestInferDomainCode:
    def test_food_keywords(self):
        assert infer_domain_code("食品容器商品檢驗規定") == "FOOD_MEDICAL"
        assert infer_domain_code("嬰兒奶粉包裝檢驗") == "FOOD_MEDICAL"

    def test_chemical_keywords(self):
        assert infer_domain_code("石綿含量限制規定") == "ENV_CHEMICAL"
        assert infer_domain_code("塗料有害物質檢驗規定") == "ENV_CHEMICAL"

    def test_default_product_safety(self):
        assert infer_domain_code("應施檢驗玩具商品規定") == "PRODUCT_SAFETY"
        assert infer_domain_code("電機設備安全規定") == "PRODUCT_SAFETY"


class TestMapToDbRecord:
    def test_required_fields_present(self):
        reg = make_reg()
        record = map_to_db_record(reg)
        for key in ("title_zh", "regulation_code", "country_id", "domain_code",
                    "status", "mandatory", "data_source", "official_url"):
            assert key in record, f"Missing key: {key}"

    def test_country_is_twn(self):
        record = map_to_db_record(make_reg())
        assert record["country_id"] == "TWN"

    def test_mandatory_true(self):
        record = map_to_db_record(make_reg())
        assert record["mandatory"] is True

    def test_domain_inferred_from_title(self):
        reg = make_reg(title_zh="石綿資訊相關規定")
        record = map_to_db_record(reg)
        assert record["domain_code"] == "ENV_CHEMICAL"
```

- [ ] **Step 2: Run tests — expect failures**

```bash
cd backend
.venv/bin/python -m pytest tests/test_bsmi_mapper.py -v 2>&1 | head -20
```

Expected: `ModuleNotFoundError`

- [ ] **Step 3: Implement mapper**

Create `backend/scripts/scrape/bsmi_mapper.py`:
```python
"""Maps ScrapedRegulation → DB-ready dict for the regulations table."""
from datetime import datetime
from scripts.scrape.bsmi_scraper import ScrapedRegulation

# Keyword → domain_code mapping (order matters — first match wins)
_DOMAIN_RULES: list[tuple[list[str], str]] = [
    (["食品", "飲料", "奶", "農藥", "藥", "醫療", "衛生"], "FOOD_MEDICAL"),
    (["石綿", "有害物質", "化學", "塗料", "RoHS", "SVHC", "重金屬", "有毒"], "ENV_CHEMICAL"),
]
_DEFAULT_DOMAIN = "PRODUCT_SAFETY"


def infer_domain_code(title_zh: str) -> str:
    """Infer domain_code from Chinese title keywords."""
    for keywords, domain in _DOMAIN_RULES:
        if any(kw in title_zh for kw in keywords):
            return domain
    return _DEFAULT_DOMAIN


def map_to_db_record(reg: ScrapedRegulation) -> dict:
    """Convert a ScrapedRegulation to a dict matching the regulations table schema."""
    now = datetime.utcnow().isoformat()
    return {
        "title_en": "",                      # BSMI regulations are Chinese-only
        "title_zh": reg.title_zh,
        "regulation_code": reg.regulation_code,
        "certification_code": None,
        "country_id": reg.country_id,
        "domain_code": infer_domain_code(reg.title_zh),
        "status": reg.status,
        "mandatory": reg.mandatory,
        "summary_en": None,
        "summary_zh": None,
        "official_url": reg.official_url,
        "issuing_body": reg.issuing_body,
        "last_verified_date": reg.last_verified_date,
        "data_source": reg.data_source,
        "created_at": now,
        "updated_at": now,
        "applicability": None,
        "requirements_en": None,
        "requirements_zh": None,
    }
```

- [ ] **Step 4: Run tests**

```bash
cd backend
.venv/bin/python -m pytest tests/test_bsmi_mapper.py -v
```

Expected: All pass.

---

### Task 6: Scrape service

**Files:**
- Create: `backend/app/services/scrape_service.py`
- Create: `backend/tests/test_scrape_service.py`

> **Design note:** The service uses `Session(engine)` (not raw `sqlite3`) for all DB access. The `database.py` engine already has `connect_args={"check_same_thread": False}`, making it safe for use in the APScheduler thread/async context. Tests pass a path to a temp DB; the service creates a fresh SQLAlchemy engine for it — avoiding any conflicts with the production connection pool.

- [ ] **Step 1: Write failing tests**

Create `backend/tests/test_scrape_service.py`:
```python
"""Tests for BsmiScrapeService upsert logic."""
import pytest
from sqlalchemy import create_engine, text
from app.services.scrape_service import BsmiScrapeService
from scripts.scrape.bsmi_scraper import ScrapedRegulation


def make_test_service(tmp_path) -> BsmiScrapeService:
    """Create a service wired to a fresh isolated SQLite DB."""
    db_path = str(tmp_path / "test.db")
    svc = BsmiScrapeService(db_path=db_path)
    svc._init_db()
    return svc


def make_scraped(**kw) -> ScrapedRegulation:
    defaults = dict(
        title_zh="測試法規",
        regulation_code="BSMI-test001",
        official_url="https://www.bsmi.gov.tw/test",
        last_verified_date="2026-01-15",
        doc_type="viewLE",
    )
    defaults.update(kw)
    return ScrapedRegulation(**defaults)


class TestUpsertLogic:
    def test_new_record_is_inserted(self, tmp_path):
        """A regulation not in DB should be inserted."""
        svc = make_test_service(tmp_path)
        result = svc.upsert_regulation(make_scraped())
        assert result == "inserted"

    def test_duplicate_is_skipped(self, tmp_path):
        """Same regulation_code + same date should not insert twice."""
        svc = make_test_service(tmp_path)
        svc.upsert_regulation(make_scraped())
        result = svc.upsert_regulation(make_scraped())
        assert result == "skipped"

    def test_updated_date_triggers_update(self, tmp_path):
        """Same code but newer date should update the record."""
        svc = make_test_service(tmp_path)
        svc.upsert_regulation(make_scraped(last_verified_date="2025-01-01"))
        result = svc.upsert_regulation(make_scraped(last_verified_date="2026-06-01"))
        assert result == "updated"
```

- [ ] **Step 2: Run tests — expect failures**

```bash
cd backend
.venv/bin/python -m pytest tests/test_scrape_service.py -v 2>&1 | head -20
```

- [ ] **Step 3: Implement service**

Create `backend/app/services/scrape_service.py`:
```python
"""Orchestrates BSMI scraping: fetch → map → upsert → log.

Uses Session(engine) for all DB access — consistent with the rest of the
codebase and safe in the APScheduler async context because the engine
already has check_same_thread=False.
"""
import logging
from datetime import datetime
from typing import Literal

from sqlalchemy import create_engine, text
from sqlmodel import Session

from app.database import engine as _default_engine
from scripts.scrape.bsmi_scraper import BsmiScraper, ScrapedRegulation
from scripts.scrape.bsmi_mapper import map_to_db_record

logger = logging.getLogger(__name__)

UpsertResult = Literal["inserted", "updated", "skipped", "error"]


class BsmiScrapeService:
    """
    Orchestrates BSMI scraping. Accepts an optional db_path for test isolation;
    production uses the shared engine from app.database.
    """

    def __init__(self, db_path: str | None = None):
        if db_path:
            self._engine = create_engine(
                f"sqlite:///{db_path}",
                connect_args={"check_same_thread": False},
            )
        else:
            self._engine = _default_engine

    def _init_db(self) -> None:
        """Create minimal test schema. Call ONLY from tests."""
        with self._engine.connect() as conn:
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS regulations (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title_en VARCHAR NOT NULL DEFAULT '',
                    title_zh VARCHAR,
                    regulation_code VARCHAR,
                    certification_code VARCHAR,
                    country_id VARCHAR NOT NULL,
                    domain_code VARCHAR NOT NULL,
                    status VARCHAR NOT NULL DEFAULT 'active',
                    mandatory BOOLEAN NOT NULL DEFAULT 1,
                    applicability VARCHAR,
                    summary_en VARCHAR,
                    summary_zh VARCHAR,
                    requirements_en VARCHAR,
                    requirements_zh VARCHAR,
                    issuing_body VARCHAR,
                    official_url VARCHAR,
                    last_verified_date DATE,
                    data_source VARCHAR NOT NULL DEFAULT 'BSMI',
                    created_at DATETIME NOT NULL,
                    updated_at DATETIME NOT NULL
                )
            """))
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS scrape_logs (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    source VARCHAR NOT NULL,
                    started_at DATETIME NOT NULL,
                    finished_at DATETIME,
                    inserted INTEGER DEFAULT 0,
                    updated INTEGER DEFAULT 0,
                    skipped INTEGER DEFAULT 0,
                    errors INTEGER DEFAULT 0,
                    status VARCHAR DEFAULT 'running',
                    error_message TEXT
                )
            """))
            conn.commit()

    async def run_full_scrape(self) -> dict:
        """Main entry point. Scrape BSMI → upsert all → return summary."""
        started = datetime.utcnow()
        log_id = self._start_log("BSMI", started)

        counts = {"inserted": 0, "updated": 0, "skipped": 0, "errors": 0}
        try:
            scraper = BsmiScraper()
            items = await scraper.scrape_all()

            for item in items:
                try:
                    result = self.upsert_regulation(item)
                    counts[result] += 1
                except Exception as exc:
                    # Partial failure: log the item error and continue
                    counts["errors"] += 1
                    logger.warning(
                        "Error upserting %s: %s", item.regulation_code, exc
                    )

            status = "success" if counts["errors"] == 0 else "partial"
            self._finish_log(log_id, counts, status)
        except Exception as exc:
            counts["errors"] += 1
            self._finish_log(log_id, counts, "failed", str(exc))
            raise

        return {**counts, "source": "BSMI", "started_at": started.isoformat()}

    def upsert_regulation(self, reg: ScrapedRegulation) -> UpsertResult:
        """Insert or update a regulation. Returns the action taken.

        Uses LIMIT 1 on SELECT because regulation_code has no UNIQUE constraint
        (multiple rows with the same code are theoretically possible after manual
        seed operations). LIMIT 1 ensures we always get a single deterministic row.
        """
        record = map_to_db_record(reg)
        with Session(self._engine) as session:
            row = session.execute(
                text(
                    "SELECT id, last_verified_date FROM regulations "
                    "WHERE regulation_code = :code LIMIT 1"
                ),
                {"code": record["regulation_code"]},
            ).first()

            if row is None:
                cols = ", ".join(record.keys())
                placeholders = ", ".join(f":{k}" for k in record.keys())
                session.execute(
                    text(f"INSERT INTO regulations ({cols}) VALUES ({placeholders})"),
                    record,
                )
                session.commit()
                return "inserted"

            existing_id, existing_date = row
            if existing_date and record["last_verified_date"] > existing_date:
                session.execute(
                    text("""
                        UPDATE regulations
                        SET title_zh = :title_zh,
                            official_url = :url,
                            last_verified_date = :date,
                            updated_at = :now,
                            domain_code = :domain
                        WHERE id = :id
                    """),
                    {
                        "title_zh": record["title_zh"],
                        "url": record["official_url"],
                        "date": record["last_verified_date"],
                        "now": datetime.utcnow().isoformat(),
                        "domain": record["domain_code"],
                        "id": existing_id,
                    },
                )
                session.commit()
                return "updated"

            return "skipped"

    def _start_log(self, source: str, started: datetime) -> int:
        with Session(self._engine) as session:
            result = session.execute(
                text(
                    "INSERT INTO scrape_logs (source, started_at, status) "
                    "VALUES (:src, :ts, 'running')"
                ),
                {"src": source, "ts": started.isoformat()},
            )
            session.commit()
            return result.lastrowid

    def _finish_log(
        self,
        log_id: int,
        counts: dict,
        status: str,
        error_message: str | None = None,
    ) -> None:
        with Session(self._engine) as session:
            session.execute(
                text("""
                    UPDATE scrape_logs
                    SET finished_at = :ts,
                        inserted = :ins,
                        updated = :upd,
                        skipped = :skip,
                        errors = :err,
                        status = :status,
                        error_message = :msg
                    WHERE id = :id
                """),
                {
                    "ts": datetime.utcnow().isoformat(),
                    "ins": counts["inserted"],
                    "upd": counts["updated"],
                    "skip": counts["skipped"],
                    "err": counts["errors"],
                    "status": status,
                    "msg": error_message,
                    "id": log_id,
                },
            )
            session.commit()
```

- [ ] **Step 4: Run tests**

```bash
cd backend
.venv/bin/python -m pytest tests/test_scrape_service.py -v
```

Expected: All 3 pass.

- [ ] **Step 5: Commit**

```bash
cd /Users/changchiwu/Documents/全球檢測法法規工具分析
git add backend/scripts/scrape/bsmi_mapper.py \
        backend/tests/test_bsmi_mapper.py \
        backend/app/services/scrape_service.py \
        backend/tests/test_scrape_service.py
git commit -m "feat(scraper): add domain mapper and BsmiScrapeService with Session(engine) upsert"
```

---

## Chunk 4: API + Scheduler Integration

### Task 7: Admin router (manual trigger + logs)

**Files:**
- Create: `backend/tests/test_admin_router.py`
- Create: `backend/app/routers/admin.py`
- Modify: `backend/main.py` (include router)

- [ ] **Step 1: Write failing tests for admin router**

Create `backend/tests/test_admin_router.py`:
```python
"""Tests for admin scrape trigger and log endpoints."""
from fastapi import FastAPI
from fastapi.testclient import TestClient
from unittest.mock import AsyncMock, patch

# Import only the admin router — avoids spinning up the full app
from app.routers.admin import router

test_app = FastAPI()
test_app.include_router(router)
client = TestClient(test_app)


class TestTriggerScrape:
    def test_returns_200(self):
        with patch("app.routers.admin.BsmiScrapeService") as mock_cls:
            mock_cls.return_value.run_full_scrape = AsyncMock()
            resp = client.post("/api/v1/admin/scrape/bsmi")
        assert resp.status_code == 200

    def test_returns_started_status(self):
        with patch("app.routers.admin.BsmiScrapeService") as mock_cls:
            mock_cls.return_value.run_full_scrape = AsyncMock()
            resp = client.post("/api/v1/admin/scrape/bsmi")
        assert resp.json()["status"] == "started"


class TestGetLogs:
    def test_returns_200(self):
        resp = client.get("/api/v1/admin/scrape/logs")
        assert resp.status_code == 200

    def test_response_has_logs_key(self):
        resp = client.get("/api/v1/admin/scrape/logs")
        assert "logs" in resp.json()
```

- [ ] **Step 2: Run tests — expect import failures**

```bash
cd backend
.venv/bin/python -m pytest tests/test_admin_router.py -v 2>&1 | head -20
```

Expected: `ModuleNotFoundError: No module named 'app.routers.admin'`

- [ ] **Step 3: Create admin router**

Create `backend/app/routers/admin.py`:
```python
"""Admin endpoints: manual scrape trigger, scrape log viewer."""
import sqlite3
from pathlib import Path
from fastapi import APIRouter, BackgroundTasks

from app.services.scrape_service import BsmiScrapeService

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])

_DB_PATH = str(Path(__file__).parent.parent.parent / "data" / "regulations.db")


@router.post("/scrape/bsmi", summary="Trigger BSMI scrape immediately")
async def trigger_bsmi_scrape(background_tasks: BackgroundTasks):
    """
    Kick off a BSMI scrape in the background.
    Returns immediately; check /scrape/logs for progress.
    """
    svc = BsmiScrapeService()
    background_tasks.add_task(svc.run_full_scrape)
    return {"status": "started", "message": "BSMI scrape triggered in background"}


@router.get("/scrape/logs", summary="List recent scrape runs")
def get_scrape_logs(limit: int = 20):
    """Return the most recent scrape log entries."""
    conn = sqlite3.connect(_DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        rows = conn.execute(
            """SELECT id, source, started_at, finished_at,
                      inserted, updated, skipped, errors, status, error_message
               FROM scrape_logs
               ORDER BY id DESC
               LIMIT ?""",
            (limit,),
        ).fetchall()
        return {"logs": [dict(r) for r in rows]}
    finally:
        conn.close()
```

- [ ] **Step 4: Run tests — expect pass**

```bash
cd backend
.venv/bin/python -m pytest tests/test_admin_router.py -v
```

Expected: All 4 tests pass.

- [ ] **Step 5: Register router in main.py**

In `backend/main.py`, add the admin router import and include it:
```python
from app.routers.admin import router as admin_router

# after the existing include_router calls:
app.include_router(admin_router)
```

- [ ] **Step 6: Commit**

```bash
cd /Users/changchiwu/Documents/全球檢測法法規工具分析
git add backend/tests/test_admin_router.py \
        backend/app/routers/admin.py \
        backend/main.py
git commit -m "feat(scraper): add admin router for manual trigger and scrape log viewer"
```

---

### Task 8: APScheduler — weekly auto-scrape

**Files:**
- Create: `backend/app/scheduler.py`
- Modify: `backend/main.py` (replace deprecated `@app.on_event("startup")` with lifespan)

> **Why lifespan migration?** FastAPI deprecated `@app.on_event("startup")` in favour of the `lifespan` context manager. APScheduler must be started and stopped in the same lifespan scope; mixing it with `on_event` handlers creates race conditions on startup ordering. The migration is mechanical: wrap both `create_db_and_tables()` and `scheduler.start()` in one lifespan function.

- [ ] **Step 1: Create scheduler module**

Create `backend/app/scheduler.py`:
```python
"""APScheduler setup for periodic BSMI regulation scraping.

Schedule: every Monday at 02:00 local time.
BSMI's update cadence is ~2-4 regulations/month; weekly scraping is sufficient.
max_instances=1 prevents overlapping runs if a scrape takes >1 week (extremely
unlikely, but guards against scheduler drift on slow machines).
misfire_grace_time=3600 allows the job to start up to 1h late (e.g. after a
server restart that falls mid-Monday).
"""
import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from app.services.scrape_service import BsmiScrapeService

logger = logging.getLogger(__name__)

scheduler = AsyncIOScheduler()


async def _run_bsmi_scrape() -> None:
    """Scheduled job: run BSMI scrape and log results."""
    logger.info("[Scheduler] Starting scheduled BSMI scrape...")
    try:
        svc = BsmiScrapeService()
        result = await svc.run_full_scrape()
        logger.info(
            "[Scheduler] BSMI scrape complete — "
            "inserted=%d updated=%d skipped=%d errors=%d",
            result["inserted"],
            result["updated"],
            result["skipped"],
            result["errors"],
        )
    except Exception as exc:
        logger.error("[Scheduler] BSMI scrape failed: %s", exc)


def setup_scheduler() -> AsyncIOScheduler:
    """Register all scheduled jobs and return the scheduler (not yet started)."""
    scheduler.add_job(
        _run_bsmi_scrape,
        trigger=CronTrigger(day_of_week="mon", hour=2, minute=0),
        id="bsmi_weekly",
        name="BSMI weekly regulation scrape",
        replace_existing=True,
        max_instances=1,          # no overlapping runs
        misfire_grace_time=3600,  # allow 1h late start after restart
    )
    return scheduler
```

- [ ] **Step 2: Verify scheduler test**

Create `backend/tests/test_scheduler.py`:
```python
"""Verify scheduler job registration."""
from app.scheduler import setup_scheduler


def test_bsmi_job_registered():
    sched = setup_scheduler()
    job_ids = [job.id for job in sched.get_jobs()]
    assert "bsmi_weekly" in job_ids


def test_bsmi_job_max_instances():
    sched = setup_scheduler()
    job = sched.get_job("bsmi_weekly")
    assert job.max_instances == 1
```

Run:
```bash
cd backend
.venv/bin/python -m pytest tests/test_scheduler.py -v
```

Expected: Both tests pass.

- [ ] **Step 3: Migrate main.py from @app.on_event to lifespan**

The current `backend/main.py` has:
```python
@app.on_event("startup")
def on_startup():
    create_db_and_tables()

app = FastAPI(...)
```

Replace the entire `main.py` with the lifespan version:
```python
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import create_db_and_tables
from app.scheduler import setup_scheduler

# Import all models so SQLModel registers them before create_all
from app.models import Country, Domain, Regulation, QueryLog, ScrapeLog  # noqa: F401

from app.routers import regulations, ai, compare, reports, market, planner
from app.routers.admin import router as admin_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # ── Startup ──────────────────────────────────────────────
    create_db_and_tables()          # create/migrate SQLite tables
    sched = setup_scheduler()
    sched.start()
    # ── Yield (app runs) ─────────────────────────────────────
    yield
    # ── Shutdown ─────────────────────────────────────────────
    sched.shutdown(wait=False)


app = FastAPI(
    title="Global Testing Regulations API",
    description="API for querying global testing and certification regulations",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/v1/health")
def health():
    return {"status": "ok", "version": "1.0.0"}


app.include_router(regulations.router, prefix="/api/v1")
app.include_router(ai.router, prefix="/api/v1")
app.include_router(compare.router, prefix="/api/v1")
app.include_router(reports.router, prefix="/api/v1")
app.include_router(market.router,   prefix="/api/v1")
app.include_router(planner.router,  prefix="/api/v1")
app.include_router(admin_router)
```

- [ ] **Step 4: Verify scheduler registers on startup**

Restart backend:
```bash
cd backend
.venv/bin/uvicorn main:app --reload --port 8000
```

Look in logs for:
```
Scheduler started
Job "BSMI weekly regulation scrape" added; next run: ...Monday...
```

Also verify health check still works:
```bash
curl -s http://localhost:8000/api/v1/health
```

Expected: `{"status":"ok","version":"1.0.0"}`

- [ ] **Step 5: Commit**

```bash
cd /Users/changchiwu/Documents/全球檢測法法規工具分析
git add backend/app/scheduler.py \
        backend/tests/test_scheduler.py \
        backend/main.py
git commit -m "feat(scraper): add APScheduler weekly BSMI scrape; migrate main.py to lifespan"
```

---

## Chunk 5: Live Run + Verification

### Task 9: Run CLI scraper against live BSMI

**Files:**
- Create: `backend/scripts/run_bsmi_scrape.py`

- [ ] **Step 1: Create standalone CLI runner**

Create `backend/scripts/run_bsmi_scrape.py`:
```python
#!/usr/bin/env python3
"""Standalone CLI to run BSMI scrape immediately.

Usage:
    cd backend
    .venv/bin/python scripts/run_bsmi_scrape.py
"""
import asyncio
import sys
from pathlib import Path

# Make app/ importable
sys.path.insert(0, str(Path(__file__).parent.parent))

from app.services.scrape_service import BsmiScrapeService


async def main():
    print("🔍 Starting BSMI scrape...")
    svc = BsmiScrapeService()
    result = await svc.run_full_scrape()
    print(f"""
✅ Done!
   Inserted: {result['inserted']}
   Updated:  {result['updated']}
   Skipped:  {result['skipped']}
   Errors:   {result['errors']}
""")


if __name__ == "__main__":
    asyncio.run(main())
```

- [ ] **Step 2: Run it**

```bash
cd backend
.venv/bin/python scripts/run_bsmi_scrape.py
```

Expected output:
```
🔍 Starting BSMI scrape...
✅ Done!
   Inserted: ~300+
   Updated:  0
   Skipped:  ~50 (already in DB from manual seed)
   Errors:   0
```

If errors > 0: check the HTML structure from Task 4 Step 1 and fix the parser selectors.

- [ ] **Step 3: Verify DB count**

```bash
cd backend
sqlite3 data/regulations.db "SELECT country_id, COUNT(*) FROM regulations GROUP BY country_id;"
```

Expected: TWN count jumps from 12 to ~300+.

- [ ] **Step 4: Spot-check via API**

```bash
curl -s "http://localhost:8000/api/v1/regulations?country=TWN&page_size=5" | python3 -m json.tool | head -60
```

Expected: 5 TWN regulations returned with BSMI data.

- [ ] **Step 5: Run full test suite**

```bash
cd backend
.venv/bin/python -m pytest tests/ -v
```

Expected: All tests pass.

- [ ] **Step 6: Final commit**

```bash
cd /Users/changchiwu/Documents/全球檢測法法規工具分析
git add backend/scripts/run_bsmi_scrape.py
git commit -m "feat(scraper): add CLI runner for BSMI scrape; complete BSMI auto-scraper feature"
```

---

## Summary

| Component | File | Purpose |
|-----------|------|---------|
| Scraper | `scripts/scrape/bsmi_scraper.py` | Paginates BSMI listing, parses HTML, HTTP error handling |
| Mapper | `scripts/scrape/bsmi_mapper.py` | Infers domain, builds DB record dict |
| Service | `app/services/scrape_service.py` | Upsert via Session(engine), scrape log writer, partial-failure handling |
| Admin API | `app/routers/admin.py` | `POST /api/v1/admin/scrape/bsmi`, `GET /api/v1/admin/scrape/logs` |
| Scheduler | `app/scheduler.py` | APScheduler weekly Monday 02:00, max_instances=1 |
| CLI | `scripts/run_bsmi_scrape.py` | Manual one-shot run |
| DB model | `app/models/scrape_log.py` | ScrapeLog SQLModel table |

**Scrape schedule rationale:** BSMI publishes 2–4 updates per month (based on observed dates). Weekly Monday 02:00 gives fresh data by business hours with minimal server load.
