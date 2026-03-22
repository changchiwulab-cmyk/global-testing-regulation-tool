import logging
import uuid
import asyncio
from datetime import datetime, timezone
from pathlib import Path
from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from sqlmodel import Session
from ..database import engine
from ..schemas.report import ReportGenerateRequest, ReportStatusResponse, ReportStatus, ReportFormat
from ..config import settings

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/reports", tags=["reports"])

# In-memory job store (sufficient for single-process MVP)
_jobs: dict[str, dict] = {}


async def _generate_report_job(job_id: str, request: ReportGenerateRequest):
    _jobs[job_id]["status"] = ReportStatus.generating
    try:
        output_dir = settings.reports_output_dir_abs
        output_dir.mkdir(parents=True, exist_ok=True)

        # Allow `title` as alias for `company_name`
        if request.title and not request.company_name:
            request.company_name = request.title

        with Session(engine) as session:
            if request.format == ReportFormat.pdf:
                from ..services.report_service import generate_pdf
                path = output_dir / f"{job_id}.pdf"
                generate_pdf(session, request, str(path))
            else:
                from ..services.report_service import generate_excel
                path = output_dir / f"{job_id}.xlsx"
                generate_excel(session, request, str(path))

        _jobs[job_id]["status"] = ReportStatus.ready
        _jobs[job_id]["file_path"] = str(path)
    except Exception as e:
        logger.exception("Report generation failed for job %s", job_id)
        _jobs[job_id]["status"] = ReportStatus.error
        _jobs[job_id]["error_message"] = str(e)


@router.post("/generate", response_model=ReportStatusResponse)
async def generate_report(request: ReportGenerateRequest):
    job_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    _jobs[job_id] = {
        "status": ReportStatus.pending,
        "format": request.format,
        "file_path": None,
        "error_message": None,
        "created_at": now,
    }
    asyncio.create_task(_generate_report_job(job_id, request))
    return ReportStatusResponse(
        job_id=job_id,
        status=ReportStatus.pending,
        format=request.format,
        created_at=now,
    )


@router.get("/status/{job_id}", response_model=ReportStatusResponse)
def report_status(job_id: str):
    job = _jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    download_url = (
        f"/api/v1/reports/download/{job_id}"
        if job["status"] == ReportStatus.ready
        else None
    )
    return ReportStatusResponse(
        job_id=job_id,
        status=job["status"],
        format=job.get("format"),
        download_url=download_url,
        error_message=job.get("error_message"),
        created_at=job.get("created_at"),
    )


@router.get("/download/{job_id}")
def download_report(job_id: str):
    job = _jobs.get(job_id)
    if not job or job["status"] != ReportStatus.ready:
        raise HTTPException(status_code=404, detail="Report not ready or not found")
    file_path = Path(job["file_path"])
    if not file_path.exists():
        raise HTTPException(status_code=410, detail="報告檔案已過期，請重新產生")
    return FileResponse(str(file_path), filename=file_path.name)
