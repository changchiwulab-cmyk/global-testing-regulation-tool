import json
import logging
from pathlib import Path
from fastapi import APIRouter, HTTPException

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/market", tags=["market"])

_DATA_PATH = Path(__file__).parent.parent.parent / "data" / "market_intelligence.json"


@router.get("/intelligence")
def get_market_intelligence():
    """Return market intelligence data for all 6 supported countries."""
    try:
        return json.loads(_DATA_PATH.read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise HTTPException(status_code=503, detail="市場情報資料尚未準備好")
    except json.JSONDecodeError:
        logger.exception("market_intelligence.json is corrupted")
        raise HTTPException(status_code=500, detail="市場情報資料格式錯誤")
