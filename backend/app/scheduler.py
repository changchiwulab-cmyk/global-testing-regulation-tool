"""APScheduler configuration for background scraping jobs."""
import logging
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

logger = logging.getLogger(__name__)


async def _run_bsmi_scrape() -> None:
    """Async job function: run the BSMI scraper."""
    from app.services.bsmi_scrape_service import BsmiScrapeService
    try:
        svc = BsmiScrapeService()
        result = await svc.run()
        logger.info("Scheduled BSMI scrape complete: %s", result)
    except Exception:
        logger.exception("Scheduled BSMI scrape failed")
        # Mark any orphaned "running" logs as "failed"
        try:
            from sqlmodel import Session, text
            from app.database import engine
            with Session(engine) as session:
                session.execute(text(
                    "UPDATE scrape_logs SET status = 'failed', "
                    "error_message = 'Scheduler-level exception' "
                    "WHERE source = 'bsmi' AND status = 'running'"
                ))
                session.commit()
        except Exception:
            logger.exception("Failed to clean up orphaned scrape logs")


def setup_scheduler() -> AsyncIOScheduler:
    """Create and configure the APScheduler instance (does NOT start it)."""
    scheduler = AsyncIOScheduler()
    scheduler.add_job(
        _run_bsmi_scrape,
        trigger=CronTrigger(day_of_week="mon", hour=2, minute=0),
        id="bsmi_weekly",
        replace_existing=True,
        max_instances=1,
        misfire_grace_time=3600,
    )
    return scheduler
