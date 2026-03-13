from fastapi import APIRouter, Depends
from sqlmodel import Session
from ..database import get_session
from ..schemas.ai import AIQueryRequest, AIQueryResponse
from ..services.ai_service import query_rag, SUGGESTED_QUESTIONS

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/query", response_model=AIQueryResponse)
async def ai_query(request: AIQueryRequest, session: Session = Depends(get_session)):
    return await query_rag(session, request)


@router.get("/suggested-questions")
def suggested_questions():
    return {"questions": SUGGESTED_QUESTIONS}
