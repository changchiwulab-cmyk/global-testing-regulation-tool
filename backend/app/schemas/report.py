from pydantic import BaseModel
from typing import Optional, List
from enum import Enum


class ReportFormat(str, Enum):
    pdf = "pdf"
    excel = "excel"


class ReportStatus(str, Enum):
    processing = "processing"
    done = "done"
    failed = "failed"


class ReportGenerateRequest(BaseModel):
    format: ReportFormat
    countries: List[str]
    domains: List[str]
    include_sections: List[str] = ["summary", "requirements", "costs", "timeline"]
    company_name: Optional[str] = None


class ReportStatusResponse(BaseModel):
    job_id: str
    status: ReportStatus
    download_url: Optional[str] = None
    error: Optional[str] = None
