from sqlmodel import SQLModel, Field
from typing import Optional
from datetime import datetime, timezone


class Country(SQLModel, table=True):
    __tablename__ = "countries"

    id: str = Field(primary_key=True)  # ISO code: USA, EU, JPN, CHN
    name_en: str
    name_zh: str
    flag_emoji: Optional[str] = None
    region: Optional[str] = None
    currency: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
