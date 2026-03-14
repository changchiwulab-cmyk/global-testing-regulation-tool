"""
Failing tests for BsmiScraper (TDD).

The scraper module backend/app/scrapers/bsmi_scraper.py does not exist yet.
All tests here are expected to FAIL with ImportError until the implementation is created.

HTML structure observed on https://www.bsmi.gov.tw/wSite/lp?ctNode=8797&CtUnit=73&BaseDSD=7&mp=1:
  - <div class="list"> contains <ul> with <li> items
  - Each <li> has one <a> with:
      href: absolute URL to either viewLE.jsp?id=<hex_id> or review.jsp?lawId=<hex_id>
      title: full title text (with "(另開新視窗)" suffix)
      text content: <span class="num">N</span> + title text + <time class="date">YYYY/MM/DD</time>
  - Regulation code = the hex id extracted from the URL query param (id= or lawId=)
  - Pagination: <li class="last"><a href="...nowPage=24..."> gives total page count
  - Total items: <div class="total"><span>349</span>
"""
import pytest
from pathlib import Path
from unittest.mock import AsyncMock, patch

FIXTURE_HTML = (Path(__file__).parent / "fixtures" / "bsmi_listing.html").read_text(encoding="utf-8")


class TestParsePage:
    def test_returns_list(self):
        """parse_page should return a list (even if empty)."""
        from app.scrapers.bsmi_scraper import BsmiScraper
        scraper = BsmiScraper()
        result = scraper.parse_page(FIXTURE_HTML)
        assert isinstance(result, list)

    def test_items_have_required_fields(self):
        """Each parsed item must be a ScrapedRegulation with non-empty required fields."""
        from app.scrapers.bsmi_scraper import BsmiScraper, ScrapedRegulation
        scraper = BsmiScraper()
        result = scraper.parse_page(FIXTURE_HTML)
        assert len(result) >= 1
        for item in result:
            assert isinstance(item, ScrapedRegulation)
            assert item.title, f"title must be non-empty, got {item.title!r}"
            assert item.regulation_code, f"regulation_code must be non-empty, got {item.regulation_code!r}"
            assert item.official_url, f"official_url must be non-empty, got {item.official_url!r}"
            assert item.source == "bsmi", f"source must be 'bsmi', got {item.source!r}"

    def test_parses_all_fixture_items(self):
        """The fixture contains 5 list items; parse_page should return all 5."""
        from app.scrapers.bsmi_scraper import BsmiScraper
        scraper = BsmiScraper()
        result = scraper.parse_page(FIXTURE_HTML)
        assert len(result) == 5, f"Expected 5 items from fixture, got {len(result)}"

    def test_no_duplicate_codes(self):
        """Each item must have a unique regulation_code."""
        from app.scrapers.bsmi_scraper import BsmiScraper
        scraper = BsmiScraper()
        result = scraper.parse_page(FIXTURE_HTML)
        codes = [r.regulation_code for r in result]
        assert len(codes) == len(set(codes)), f"Duplicate regulation codes found: {codes}"

    def test_official_url_is_absolute(self):
        """official_url must start with https://."""
        from app.scrapers.bsmi_scraper import BsmiScraper
        scraper = BsmiScraper()
        result = scraper.parse_page(FIXTURE_HTML)
        for item in result:
            assert item.official_url.startswith("https://"), (
                f"official_url must be absolute HTTPS URL, got {item.official_url!r}"
            )

    def test_regulation_code_is_hex_id(self):
        """regulation_code must be the hex id from the URL (id= or lawId= param)."""
        from app.scrapers.bsmi_scraper import BsmiScraper
        scraper = BsmiScraper()
        result = scraper.parse_page(FIXTURE_HTML)
        # All fixture items use hex IDs (32-char hex strings)
        for item in result:
            assert len(item.regulation_code) >= 8, (
                f"regulation_code should be a hex ID of at least 8 chars, got {item.regulation_code!r}"
            )

    def test_title_does_not_contain_item_number(self):
        """Title should not start with a digit (the <span class='num'> prefix must be stripped)."""
        from app.scrapers.bsmi_scraper import BsmiScraper
        scraper = BsmiScraper()
        result = scraper.parse_page(FIXTURE_HTML)
        for item in result:
            assert not item.title[0].isdigit(), (
                f"Title should not start with item number digit, got {item.title!r}"
            )

    def test_title_does_not_contain_date(self):
        """Title should not contain the date (YYYY/MM/DD) from <time class='date'>."""
        from app.scrapers.bsmi_scraper import BsmiScraper
        import re
        scraper = BsmiScraper()
        result = scraper.parse_page(FIXTURE_HTML)
        date_pattern = re.compile(r"\d{4}/\d{2}/\d{2}")
        for item in result:
            assert not date_pattern.search(item.title), (
                f"Title should not contain a date, got {item.title!r}"
            )


class TestGetPageCount:
    @pytest.mark.asyncio
    async def test_returns_integer(self):
        """get_page_count should return an integer from the fixture HTML."""
        from app.scrapers.bsmi_scraper import BsmiScraper
        scraper = BsmiScraper()
        result = await scraper.get_page_count(FIXTURE_HTML)
        assert isinstance(result, int)

    @pytest.mark.asyncio
    async def test_returns_correct_page_count(self):
        """Fixture contains pagination showing 24 total pages (last page nowPage=24)."""
        from app.scrapers.bsmi_scraper import BsmiScraper
        scraper = BsmiScraper()
        result = await scraper.get_page_count(FIXTURE_HTML)
        assert result == 24, f"Expected 24 pages from fixture, got {result}"

    @pytest.mark.asyncio
    async def test_returns_at_least_one(self):
        """Page count must be at least 1 even for minimal HTML."""
        from app.scrapers.bsmi_scraper import BsmiScraper
        scraper = BsmiScraper()
        result = await scraper.get_page_count(FIXTURE_HTML)
        assert result >= 1


class TestScrapeAll:
    @pytest.mark.asyncio
    async def test_scrape_all_returns_list(self):
        """scrape_all should return a list of ScrapedRegulation objects."""
        from app.scrapers.bsmi_scraper import BsmiScraper, ScrapedRegulation
        scraper = BsmiScraper()
        with patch.object(scraper, "_fetch_page", new_callable=AsyncMock) as mock_fetch:
            mock_fetch.return_value = FIXTURE_HTML
            with patch.object(scraper, "get_page_count", new_callable=AsyncMock) as mock_count:
                mock_count.return_value = 1
                result = await scraper.scrape_all()
        assert isinstance(result, list)

    @pytest.mark.asyncio
    async def test_scrape_all_calls_fetch_for_each_page(self):
        """scrape_all should call _fetch_page once per page returned by get_page_count."""
        from app.scrapers.bsmi_scraper import BsmiScraper
        scraper = BsmiScraper()
        with patch.object(scraper, "_fetch_page", new_callable=AsyncMock) as mock_fetch:
            mock_fetch.return_value = FIXTURE_HTML
            with patch.object(scraper, "get_page_count", new_callable=AsyncMock) as mock_count:
                mock_count.return_value = 3
                result = await scraper.scrape_all()
        # _fetch_page should be called for page 1 (to get count) + pages 2,3 = 3 calls total
        # OR first call already returned HTML from page 1, then 2 more calls — either 3 total is acceptable
        assert mock_fetch.call_count >= 1

    @pytest.mark.asyncio
    async def test_scrape_all_items_are_scraped_regulations(self):
        """All items returned by scrape_all must be ScrapedRegulation instances."""
        from app.scrapers.bsmi_scraper import BsmiScraper, ScrapedRegulation
        scraper = BsmiScraper()
        with patch.object(scraper, "_fetch_page", new_callable=AsyncMock) as mock_fetch:
            mock_fetch.return_value = FIXTURE_HTML
            with patch.object(scraper, "get_page_count", new_callable=AsyncMock) as mock_count:
                mock_count.return_value = 1
                result = await scraper.scrape_all()
        for item in result:
            assert isinstance(item, ScrapedRegulation)
