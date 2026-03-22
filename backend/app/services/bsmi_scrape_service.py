"""BsmiScrapeService — coordinator that runs the BSMI scraper, maps domains,
upserts regulations into the DB, and writes a ScrapeLog record.
"""
import logging
from datetime import datetime, date, timezone
from typing import Optional

from sqlmodel import Session
from sqlalchemy import Engine, text

from app.models.scrape_log import ScrapeLog
from app.scrapers.bsmi_scraper import BsmiScraper, ScrapedRegulation
from app.scrapers.domain_mapper import map_title_to_domain

logger = logging.getLogger(__name__)

# Sentinel values returned by _upsert_regulation
_INSERTED = "inserted"
_UPDATED = "updated"
_SKIPPED = "skipped"


class BsmiScrapeService:
    """Orchestrates a full BSMI scrape cycle.

    Parameters
    ----------
    engine:
        SQLAlchemy engine to use for all DB operations. Defaults to the
        production engine from ``app.database``. Pass an isolated engine
        in tests for full isolation.
    """

    def __init__(self, engine: Optional[Engine] = None) -> None:
        if engine is None:
            from app.database import engine as _default_engine
            engine = _default_engine
        self._engine = engine
        self.scraper = BsmiScraper()

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    async def run(self) -> dict:
        """Execute one full scrape cycle.

        Returns
        -------
        dict with keys: status, inserted, updated, skipped, errors
        """
        log = self._create_log()

        inserted = updated = skipped = errors = 0
        error_messages: list[str] = []

        try:
            items: list[ScrapedRegulation] = await self.scraper.scrape_all()
        except Exception as exc:
            logger.error("scrape_all() failed: %s", exc)
            self._finish_log(log, "failed", 0, 0, 0, 1, str(exc))
            return {"status": "failed", "inserted": 0, "updated": 0, "skipped": 0, "errors": 1}

        for item in items:
            try:
                outcome = self._upsert_regulation(item)
                if outcome == _INSERTED:
                    inserted += 1
                elif outcome == _UPDATED:
                    updated += 1
                else:
                    skipped += 1
            except Exception as exc:
                errors += 1
                msg = f"Error upserting regulation '{item.regulation_code}': {exc}"
                logger.warning(msg)
                error_messages.append(msg)

        final_status = "success" if errors == 0 else "partial"
        error_summary = "; ".join(error_messages[:5]) if error_messages else None
        self._finish_log(log, final_status, inserted, updated, skipped, errors, error_summary)

        return {
            "status": final_status,
            "inserted": inserted,
            "updated": updated,
            "skipped": skipped,
            "errors": errors,
        }

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    def _create_log(self) -> ScrapeLog:
        """Insert a ScrapeLog row with status='running' and return the instance."""
        log = ScrapeLog(
            source="bsmi",
            started_at=datetime.now(timezone.utc),
            status="running",
        )
        with Session(self._engine) as session:
            session.add(log)
            session.commit()
            session.refresh(log)
        return log

    def _finish_log(
        self,
        log: ScrapeLog,
        status: str,
        inserted: int,
        updated: int,
        skipped: int,
        errors: int,
        error_message: Optional[str],
    ) -> None:
        """Update the ScrapeLog row with final counts and status."""
        with Session(self._engine) as session:
            db_log = session.get(ScrapeLog, log.id)
            if db_log is None:
                logger.error("ScrapeLog id=%s not found during finish", log.id)
                return
            db_log.finished_at = datetime.now(timezone.utc)
            db_log.status = status
            db_log.items_inserted = inserted
            db_log.items_updated = updated
            db_log.items_skipped = skipped
            db_log.items_error = errors
            db_log.error_message = error_message
            session.add(db_log)
            session.commit()

    def _upsert_regulation(self, item: ScrapedRegulation) -> str:
        """Insert or update one regulation.

        Raises ValueError if the item is missing required fields.

        Returns
        -------
        "inserted" | "updated" | "skipped"
        """
        # Validate required fields — skip blank items
        if not item.regulation_code or not item.title or not item.official_url:
            raise ValueError(
                f"regulation_code, title, and official_url are all required; "
                f"got code={item.regulation_code!r}, title={item.title!r}"
            )

        domain_code = map_title_to_domain(item.title)
        today_str = date.today().isoformat()

        with Session(self._engine) as session:
            # Check for an existing row by regulation_code
            row = session.execute(
                text(
                    "SELECT id, title_zh FROM regulations "
                    "WHERE regulation_code = :code LIMIT 1"
                ),
                {"code": item.regulation_code},
            ).first()

            if row is None:
                # INSERT new regulation
                session.execute(
                    text(
                        """
                        INSERT INTO regulations
                            (title_en, title_zh, regulation_code, country_id,
                             domain_code, data_source, official_url,
                             mandatory, last_verified_date,
                             status, created_at, updated_at)
                        VALUES
                            (:title_en, :title_zh, :regulation_code, :country_id,
                             :domain_code, :data_source, :official_url,
                             :mandatory, :last_verified_date,
                             'active', :now, :now)
                        """
                    ),
                    {
                        "title_en": item.title,
                        "title_zh": item.title,
                        "regulation_code": item.regulation_code,
                        "country_id": "TWN",
                        "domain_code": domain_code,
                        "data_source": "bsmi",
                        "official_url": item.official_url,
                        "mandatory": True,
                        "last_verified_date": today_str,
                        "now": datetime.now(timezone.utc).isoformat(sep=" "),
                    },
                )
                session.commit()
                return _INSERTED

            existing_id, existing_title_zh = row[0], row[1]

            if existing_title_zh == item.title:
                return _SKIPPED

            # Title has changed — UPDATE
            session.execute(
                text(
                    "UPDATE regulations "
                    "SET title_zh = :title_zh, "
                    "    last_verified_date = :last_verified_date, "
                    "    updated_at = :now "
                    "WHERE id = :id"
                ),
                {
                    "title_zh": item.title,
                    "last_verified_date": today_str,
                    "now": datetime.now(timezone.utc).isoformat(sep=" "),
                    "id": existing_id,
                },
            )
            session.commit()
            return _UPDATED
