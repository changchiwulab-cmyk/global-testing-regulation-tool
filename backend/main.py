from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.database import create_db_and_tables
from app.scheduler import setup_scheduler

# Import models so SQLModel registers them before create_all
from app.models import Country, Domain, Regulation, QueryLog, ScrapeLog  # noqa: F401

from app.routers import regulations, ai, compare, reports, market, planner
from app.routers.admin import router as admin_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    create_db_and_tables()
    scheduler = setup_scheduler()
    scheduler.start()
    yield
    scheduler.shutdown(wait=False)


app = FastAPI(
    title="Global Testing Regulations API",
    description="API for querying global testing and certification regulations",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    """Root endpoint — redirect or show API info."""
    return {
        "name": "全球檢測法規工具 API",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/api/v1/health",
        "frontend": "http://localhost:3000",
    }


@app.get("/api/v1/health")
def health():
    return {"status": "ok", "version": "1.0.0"}


app.include_router(regulations.router, prefix="/api/v1")
app.include_router(ai.router, prefix="/api/v1")
app.include_router(compare.router, prefix="/api/v1")
app.include_router(reports.router, prefix="/api/v1")
app.include_router(market.router,   prefix="/api/v1")
app.include_router(planner.router,  prefix="/api/v1")
app.include_router(admin_router)
