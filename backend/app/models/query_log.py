from sqlmodel import SQLModel, Field
from typing import Optional
from datetime import datetime, timezone


class QueryLog(SQLModel, table=True):
    __tablename__ = "query_logs"

    id: Optional[int] = Field(default=None, primary_key=True)
    session_id: Optional[str] = None
    user_query: str
    retrieved_ids: Optional[str] = None    # JSON array of regulation IDs
    ai_response: Optional[str] = None
    tokens_used: Optional[int] = None
    latency_ms: Optional[int] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
