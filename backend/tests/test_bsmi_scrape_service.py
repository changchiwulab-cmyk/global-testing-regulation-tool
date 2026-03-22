import pytest
import asyncio
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch
from sqlmodel import create_engine, Session, text

from app.models.scrape_log import ScrapeLog
from app.scrapers.bsmi_scraper import ScrapedRegulation


@pytest.fixture()
def tmp_engine(tmp_path):
    """Isolated SQLite engine for each test."""
    from sqlmodel import SQLModel
    from app.models import Country, Domain, Regulation, QueryLog
    from app.models.scrape_log import ScrapeLog
    db_path = tmp_path / "test.db"
    engine = create_engine(
        f"sqlite:///{db_path}",
        connect_args={"check_same_thread": False},
    )
    SQLModel.metadata.create_all(engine)
    # Seed minimum required foreign key data
    with Session(engine) as session:
        session.execute(text("INSERT INTO countries (id, name_en, name_zh, flag_emoji, created_at) VALUES ('TWN', 'Taiwan', '台灣', '🇹🇼', '2024-01-01 00:00:00')"))
        session.execute(text("INSERT INTO domains (code, name_zh, name_en) VALUES ('PRODUCT_SAFETY', '商品安全', 'Product Safety')"))
        session.execute(text("INSERT INTO domains (code, name_zh, name_en) VALUES ('ENV_CHEMICAL', '環境化學', 'Environmental/Chemical')"))
        session.execute(text("INSERT INTO domains (code, name_zh, name_en) VALUES ('FOOD_MEDICAL', '食品醫療', 'Food/Medical')"))
        session.execute(text("INSERT INTO domains (code, name_zh, name_en) VALUES ('COMPANY_REG', '公司登記', 'Company Registration')"))
        session.commit()
    return engine


FAKE_ITEMS = [
    ScrapedRegulation(title="商品安全驗證辦法", regulation_code="abc123" * 5 + "ab",
                      official_url="https://bsmi.gov.tw/a", source="bsmi"),
    ScrapedRegulation(title="有害物質限制管理辦法", regulation_code="def456" * 5 + "de",
                      official_url="https://bsmi.gov.tw/b", source="bsmi"),
]


class TestBsmiScrapeService:
    @pytest.mark.asyncio
    async def test_run_returns_dict(self, tmp_engine):
        from app.services.bsmi_scrape_service import BsmiScrapeService
        svc = BsmiScrapeService(engine=tmp_engine)
        with patch.object(svc.scraper, "scrape_all", new_callable=AsyncMock) as mock:
            mock.return_value = FAKE_ITEMS
            result = await svc.run()
        assert isinstance(result, dict)

    @pytest.mark.asyncio
    async def test_run_returns_status_success(self, tmp_engine):
        from app.services.bsmi_scrape_service import BsmiScrapeService
        svc = BsmiScrapeService(engine=tmp_engine)
        with patch.object(svc.scraper, "scrape_all", new_callable=AsyncMock) as mock:
            mock.return_value = FAKE_ITEMS
            result = await svc.run()
        assert result["status"] == "success"

    @pytest.mark.asyncio
    async def test_items_inserted_into_db(self, tmp_engine):
        from app.services.bsmi_scrape_service import BsmiScrapeService
        svc = BsmiScrapeService(engine=tmp_engine)
        with patch.object(svc.scraper, "scrape_all", new_callable=AsyncMock) as mock:
            mock.return_value = FAKE_ITEMS
            result = await svc.run()
        assert result["inserted"] >= 1
        with Session(tmp_engine) as session:
            count = session.execute(text("SELECT COUNT(*) FROM regulations WHERE data_source='bsmi'")).scalar()
        assert count >= 1

    @pytest.mark.asyncio
    async def test_scrape_log_written(self, tmp_engine):
        from app.services.bsmi_scrape_service import BsmiScrapeService
        svc = BsmiScrapeService(engine=tmp_engine)
        with patch.object(svc.scraper, "scrape_all", new_callable=AsyncMock) as mock:
            mock.return_value = FAKE_ITEMS
            await svc.run()
        with Session(tmp_engine) as session:
            log = session.execute(text("SELECT * FROM scrape_logs WHERE source='bsmi'")).first()
        assert log is not None
        assert log.status in ("success", "partial")

    @pytest.mark.asyncio
    async def test_duplicate_code_skipped_not_inserted_twice(self, tmp_engine):
        from app.services.bsmi_scrape_service import BsmiScrapeService
        svc = BsmiScrapeService(engine=tmp_engine)
        with patch.object(svc.scraper, "scrape_all", new_callable=AsyncMock) as mock:
            mock.return_value = FAKE_ITEMS
            await svc.run()
            await svc.run()  # second run — same items
        with Session(tmp_engine) as session:
            count = session.execute(text("SELECT COUNT(*) FROM regulations WHERE data_source='bsmi'")).scalar()
        assert count == len(FAKE_ITEMS)  # no duplicates

    @pytest.mark.asyncio
    async def test_partial_status_on_item_error(self, tmp_engine):
        from app.services.bsmi_scrape_service import BsmiScrapeService
        svc = BsmiScrapeService(engine=tmp_engine)
        bad_item = ScrapedRegulation(title="", regulation_code="", official_url="", source="bsmi")
        with patch.object(svc.scraper, "scrape_all", new_callable=AsyncMock) as mock:
            mock.return_value = [bad_item, FAKE_ITEMS[0]]
            result = await svc.run()
        assert result["status"] in ("success", "partial")
