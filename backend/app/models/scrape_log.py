from datetime import datetime
from typing import Optional
from sqlmodel import Field, SQLModel


class ScrapeLog(SQLModel, table=True):
    __tablename__ = "scrape_logs"

    id: Optional[int] = Field(default=None, primary_key=True)
    source: str                          # e.g. "bsmi"
    started_at: datetime
    finished_at: Optional[datetime] = None
    status: str = "running"              # running | success | partial | failed
    items_inserted: int = 0
    items_updated: int = 0
    items_skipped: int = 0
    items_error: int = 0
    error_message: Optional[str] = None
