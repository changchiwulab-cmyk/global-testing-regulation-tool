from sqlmodel import SQLModel, create_engine, Session
from pathlib import Path
from .config import settings

# Resolve absolute data dir relative to this file so the DB path is
# correct regardless of the process working directory.
_BACKEND_DIR = Path(__file__).parent.parent
_DATA_DIR = _BACKEND_DIR / "data"
_DATA_DIR.mkdir(exist_ok=True)

# Override relative sqlite paths with the resolved absolute path
_db_url = settings.DATABASE_URL
if _db_url.startswith("sqlite:///./"):
    # removeprefix gives e.g. "data/regulations.db"; resolve from backend root
    _db_url = f"sqlite:///{_BACKEND_DIR / _db_url.removeprefix('sqlite:///./') }"

engine = create_engine(
    _db_url,
    echo=settings.DEBUG,
    connect_args={"check_same_thread": False},
)


def create_db_and_tables() -> None:
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session
