import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session
from ..database import get_session
from ..schemas.ai import AIQueryRequest, AIQueryResponse
from ..services.ai_service import query_rag, SUGGESTED_QUESTIONS

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/query", response_model=AIQueryResponse)
async def ai_query(request: AIQueryRequest, session: Session = Depends(get_session)):
    try:
        return await query_rag(session, request)
    except Exception as exc:
        logger.exception("AI query failed")
        raise HTTPException(status_code=502, detail="AI 服務暫時無法使用，請稍後再試") from exc


@router.get("/suggested-questions")
def suggested_questions():
    return {"questions": SUGGESTED_QUESTIONS}
