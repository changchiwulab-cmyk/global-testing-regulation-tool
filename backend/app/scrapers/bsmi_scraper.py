from dataclasses import dataclass
from urllib.parse import urlparse, parse_qs
import logging
import re
import httpx
from bs4 import BeautifulSoup

logger = logging.getLogger(__name__)

LISTING_URL = "https://www.bsmi.gov.tw/wSite/lp?ctNode=8797&CtUnit=73&BaseDSD=7&mp=1"
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; BSMIScraper/1.0)"}


@dataclass
class ScrapedRegulation:
    title: str
    regulation_code: str
    official_url: str
    source: str = "bsmi"


class BsmiScraper:
    def parse_page(self, html: str) -> list[ScrapedRegulation]:
        """Parse a single page of HTML and return regulations found."""
        soup = BeautifulSoup(html, "html.parser")
        results: list[ScrapedRegulation] = []
        seen_codes: set[str] = set()

        list_div = soup.find("div", class_="list")
        if not list_div:
            logger.warning("BSMI HTML structure changed: <div class='list'> not found")
            return results

        ul = list_div.find("ul")
        if not ul:
            logger.warning("BSMI HTML structure changed: <ul> not found inside <div class='list'>")
            return results

        for li in ul.find_all("li"):
            a = li.find("a")
            if not a:
                continue

            href = a.get("href", "")
            if not href:
                continue

            # Extract regulation_code from id= or lawId= query param
            parsed = urlparse(href)
            qs = parse_qs(parsed.query)
            regulation_code = None
            if "id" in qs:
                regulation_code = qs["id"][0]
            elif "lawId" in qs:
                regulation_code = qs["lawId"][0]

            if not regulation_code:
                continue

            # Deduplicate by regulation_code
            if regulation_code in seen_codes:
                continue
            seen_codes.add(regulation_code)

            # Extract title from the title attribute (strip "(另開新視窗)" suffix)
            title_attr = a.get("title", "")
            if title_attr:
                title = title_attr.replace("(另開新視窗)", "").strip()
            else:
                # Fallback: extract from inner text, stripping leading number and trailing date
                # Remove <span class="num"> and <time class="date"> children
                span_num = a.find("span", class_="num")
                time_date = a.find("time", class_="date")
                if span_num:
                    span_num.extract()
                if time_date:
                    time_date.extract()
                title = a.get_text(strip=True)
                # Strip leading digits (item number)
                title = re.sub(r"^\d+", "", title).strip()
                # Strip trailing date pattern YYYY/MM/DD
                title = re.sub(r"\d{4}/\d{2}/\d{2}$", "", title).strip()

            if not title:
                continue

            # official_url: use the href directly (already absolute in the fixture)
            official_url = href
            if not official_url.startswith("https://"):
                continue

            results.append(
                ScrapedRegulation(
                    title=title,
                    regulation_code=regulation_code,
                    official_url=official_url,
                    source="bsmi",
                )
            )

        return results

    def get_page_count(self, html: str) -> int:
        """Extract total number of pages from the listing HTML."""
        soup = BeautifulSoup(html, "html.parser")

        # Find <li class="last"><a href="...nowPage=N...">
        last_li = soup.find("li", class_="last")
        if last_li:
            a = last_li.find("a")
            if a:
                href = a.get("href", "")
                parsed = urlparse(href)
                qs = parse_qs(parsed.query)
                if "nowPage" in qs:
                    try:
                        return int(qs["nowPage"][0])
                    except (ValueError, IndexError):
                        pass

        # Fallback: try to extract from the "/N" text pattern in pagination area
        pagination = soup.find("div", class_="pagination")
        if pagination:
            text = pagination.get_text()
            match = re.search(r"/\s*(\d+)\s*頁", text)
            if match:
                try:
                    return int(match.group(1))
                except ValueError:
                    pass

        logger.warning("Could not determine page count from HTML, defaulting to 1")
        return 1

    async def _fetch_page(self, page_no: int = 1) -> str:
        """Fetch one page of the listing. Raises RuntimeError on HTTP/network errors."""
        url = LISTING_URL if page_no == 1 else f"{LISTING_URL}&nowPage={page_no}"
        try:
            async with httpx.AsyncClient(
                timeout=30, follow_redirects=True, verify=False, headers=HEADERS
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

    async def scrape_all(self) -> list[ScrapedRegulation]:
        """Fetch all pages and return all regulations."""
        first_page_html = await self._fetch_page(1)
        total_pages = self.get_page_count(first_page_html)
        all_items = self.parse_page(first_page_html)
        for page_no in range(2, total_pages + 1):
            html = await self._fetch_page(page_no)
            all_items.extend(self.parse_page(html))
        return all_items
