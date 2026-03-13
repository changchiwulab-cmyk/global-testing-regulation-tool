import json
from pathlib import Path
from fastapi import APIRouter

router = APIRouter(prefix="/market", tags=["market"])

_DATA_PATH = Path(__file__).parent.parent.parent / "data" / "market_intelligence.json"


@router.get("/intelligence")
def get_market_intelligence():
    """Return market intelligence data for all 6 supported countries."""
    return json.loads(_DATA_PATH.read_text(encoding="utf-8"))
