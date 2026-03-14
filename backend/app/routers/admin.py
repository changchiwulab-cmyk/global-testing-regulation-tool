import logging
from fastapi import APIRouter, HTTPException
from app.services.bsmi_scrape_service import BsmiScrapeService
from app.database import engine
from sqlmodel import Session, text

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])


def get_scrape_logs(limit: int = 20) -> list[dict]:
    with Session(engine) as session:
        rows = session.execute(
            text("SELECT * FROM scrape_logs ORDER BY started_at DESC LIMIT :limit"),
            {"limit": limit},
        ).fetchall()
    return [dict(row._mapping) for row in rows]


@router.post("/scrape/bsmi")
async def trigger_bsmi_scrape():
    """Manually trigger a BSMI full scrape."""
    try:
        svc = BsmiScrapeService()
        result = await svc.run()
        return result
    except Exception as exc:
        logger.exception("BSMI scrape failed")
        raise HTTPException(status_code=500, detail=str(exc))


@router.get("/scrape/logs")
def list_scrape_logs(limit: int = 20):
    """List recent scrape log entries."""
    return get_scrape_logs(limit=limit)
