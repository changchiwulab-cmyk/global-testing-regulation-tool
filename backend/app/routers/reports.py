import uuid
import asyncio
from pathlib import Path
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlmodel import Session
from ..database import get_session
from ..schemas.report import ReportGenerateRequest, ReportStatusResponse, ReportStatus
from ..config import settings

router = APIRouter(prefix="/reports", tags=["reports"])

# In-memory job store (sufficient for single-process MVP)
_jobs: dict[str, dict] = {}


async def _generate_report_job(job_id: str, request: ReportGenerateRequest, session: Session):
    try:
        output_dir = Path(settings.REPORTS_OUTPUT_DIR)
        output_dir.mkdir(parents=True, exist_ok=True)

        if request.format == "pdf":
            from ..services.report_service import generate_pdf
            path = output_dir / f"{job_id}.pdf"
            generate_pdf(session, request, str(path))
        else:
            from ..services.report_service import generate_excel
            path = output_dir / f"{job_id}.xlsx"
            generate_excel(session, request, str(path))

        _jobs[job_id]["status"] = ReportStatus.done
        _jobs[job_id]["file_path"] = str(path)
    except Exception as e:
        _jobs[job_id]["status"] = ReportStatus.failed
        _jobs[job_id]["error"] = str(e)


@router.post("/generate", response_model=ReportStatusResponse)
async def generate_report(
    request: ReportGenerateRequest,
    session: Session = Depends(get_session),
):
    job_id = str(uuid.uuid4())
    _jobs[job_id] = {"status": ReportStatus.processing, "file_path": None, "error": None}
    asyncio.create_task(_generate_report_job(job_id, request, session))
    return ReportStatusResponse(job_id=job_id, status=ReportStatus.processing)


@router.get("/status/{job_id}", response_model=ReportStatusResponse)
def report_status(job_id: str):
    job = _jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    download_url = f"/api/v1/reports/download/{job_id}" if job["status"] == ReportStatus.done else None
    return ReportStatusResponse(
        job_id=job_id,
        status=job["status"],
        download_url=download_url,
        error=job.get("error"),
    )


@router.get("/download/{job_id}")
def download_report(job_id: str):
    job = _jobs.get(job_id)
    if not job or job["status"] != ReportStatus.done:
        raise HTTPException(status_code=404, detail="Report not ready or not found")
    return FileResponse(job["file_path"], filename=Path(job["file_path"]).name)
