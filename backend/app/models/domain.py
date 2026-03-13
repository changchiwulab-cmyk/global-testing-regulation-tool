from sqlmodel import SQLModel, Field
from typing import Optional


class Domain(SQLModel, table=True):
    __tablename__ = "domains"

    id: Optional[int] = Field(default=None, primary_key=True)
    code: str = Field(unique=True)  # PRODUCT_SAFETY | FOOD_MEDICAL | ENV_CHEMICAL | COMPANY_REG
    name_en: str
    name_zh: str
    description: Optional[str] = None
    icon: Optional[str] = None
