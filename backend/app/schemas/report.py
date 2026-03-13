from pydantic import BaseModel
from typing import Optional, List
from enum import Enum
from datetime import datetime


class ReportFormat(str, Enum):
    pdf = "pdf"
    excel = "excel"


class ReportStatus(str, Enum):
    # Match frontend: "pending" | "generating" | "ready" | "error"
    pending = "pending"
    generating = "generating"
    ready = "ready"
    error = "error"


class ReportGenerateRequest(BaseModel):
    format: ReportFormat
    countries: List[str]
    domains: List[str]
    include_sections: List[str] = ["summary", "requirements", "costs", "timeline"]
    company_name: Optional[str] = None
    title: Optional[str] = None      # alias for company_name (from frontend)


class ReportStatusResponse(BaseModel):
    job_id: str
    status: ReportStatus
    format: Optional[ReportFormat] = None
    download_url: Optional[str] = None
    error_message: Optional[str] = None   # frontend uses error_message not error
    created_at: Optional[str] = None
