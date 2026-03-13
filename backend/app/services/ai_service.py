import json
import time
import uuid
from typing import Optional, List
from sqlmodel import Session, select
from pinecone import Pinecone
from anthropic import Anthropic
from ..config import settings
from ..models import Regulation, QueryLog
from ..schemas.ai import AIQueryRequest, AIQueryResponse, RegulationSource

SYSTEM_PROMPT = """You are a regulatory compliance expert for the Global Testing Regulations Tool.
You help companies based in Taiwan understand international testing and certification requirements.

Rules:
1. Answer ONLY based on the provided regulation documents. Do not fabricate information.
2. If the provided context is insufficient, say so explicitly.
3. Always cite your sources using the regulation ID (e.g., [REG-42]).
4. Provide practical, actionable guidance.
5. If asked in Chinese, respond in Chinese with English technical terms where appropriate.
6. When comparing countries, be balanced and factual.
7. Always include: required certifications, estimated timeline, estimated cost, and key documents needed when describing a compliance path."""


def _build_context(regulations: List[Regulation]) -> str:
    parts = []
    for reg in regulations:
        parts.append(
            f"[REG-{reg.id}] {reg.title_en} ({reg.country_id} / {reg.domain_code})\n"
            f"Certification: {reg.certification_code or 'N/A'}\n"
            f"Summary: {reg.summary_en or 'N/A'}\n"
            f"Requirements: {reg.requirements_en or 'N/A'}\n"
            f"Timeline: {reg.typical_timeline_days or 'N/A'} days | "
            f"Cost: ~${reg.estimated_cost_usd or 'N/A'} USD\n"
        )
    return "\n---\n".join(parts)


async def query_rag(
    session: Session,
    request: AIQueryRequest,
) -> AIQueryResponse:
    start_ms = int(time.time() * 1000)
    session_id = request.session_id or str(uuid.uuid4())

    # Graceful fallback when API keys are not configured
    if not settings.PINECONE_API_KEY or not settings.ANTHROPIC_API_KEY:
        missing = []
        if not settings.PINECONE_API_KEY:
            missing.append("PINECONE_API_KEY")
        if not settings.ANTHROPIC_API_KEY:
            missing.append("ANTHROPIC_API_KEY")
        return AIQueryResponse(
            answer=(
                f"⚠️ AI assistant is not configured yet. "
                f"Please set the following environment variables in backend/.env: "
                f"{', '.join(missing)}. "
                f"See backend/.env for setup instructions."
            ),
            sources=[],
            session_id=session_id,
            tokens_used=0,
        )

    pc = Pinecone(api_key=settings.PINECONE_API_KEY)
    index = pc.Index(settings.PINECONE_INDEX_NAME)

    # Build metadata filter
    pinecone_filter: dict = {}
    if request.country_filter:
        pinecone_filter["country_id"] = {"$in": request.country_filter}
    if request.domain_filter:
        pinecone_filter["domain_code"] = {"$in": request.domain_filter}

    # Query Pinecone using integrated embedding
    query_params = {
        "inputs": {"text": request.question},
        "top_k": settings.AI_CONTEXT_DOCS,
        "include_metadata": True,
    }
    if pinecone_filter:
        query_params["filter"] = pinecone_filter

    search_results = index.search(namespace="regulations", **query_params)

    # Fetch full regulation texts from SQLite
    result_ids = []
    scores: dict[int, float] = {}
    for match in search_results.get("result", {}).get("hits", []):
        reg_id = match.get("metadata", {}).get("regulation_id")
        if reg_id:
            result_ids.append(int(reg_id))
            scores[int(reg_id)] = match.get("_score", 0.0)

    regulations = []
    if result_ids:
        regs = session.exec(
            select(Regulation).where(Regulation.id.in_(result_ids))
        ).all()
        regulations = sorted(regs, key=lambda r: scores.get(r.id, 0), reverse=True)

    context = _build_context(regulations)
    user_message = f"Regulation context:\n{context}\n\nQuestion: {request.question}"

    client = Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    response = client.messages.create(
        model=settings.CLAUDE_MODEL,
        max_tokens=settings.AI_MAX_TOKENS,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user_message}],
    )

    answer = response.content[0].text
    tokens_used = response.usage.input_tokens + response.usage.output_tokens
    latency_ms = int(time.time() * 1000) - start_ms

    # Log query
    log = QueryLog(
        session_id=session_id,
        user_query=request.question,
        retrieved_ids=json.dumps(result_ids),
        ai_response=answer,
        tokens_used=tokens_used,
        latency_ms=latency_ms,
    )
    session.add(log)
    session.commit()

    sources = [
        RegulationSource(
            regulation_id=reg.id,
            title_en=reg.title_en,
            country_id=reg.country_id,
            domain_code=reg.domain_code,
            regulation_code=reg.regulation_code,
            relevance_score=scores.get(reg.id, 0.0),
        )
        for reg in regulations
    ]

    return AIQueryResponse(
        answer=answer,
        sources=sources,
        session_id=session_id,
        tokens_used=tokens_used,
    )


SUGGESTED_QUESTIONS = [
    "台灣公司要進美國市場，電子產品需要哪些認證？",
    "What certifications does an electronic product need to enter the EU market?",
    "日本市場對食品進口有哪些法規要求？",
    "中國市場的強制性產品認證 (CCC) 適用範圍是什麼？",
    "Compare the timeline and cost for FCC vs CE certification.",
    "在美國設立台灣公司的分公司需要哪些步驟？",
    "What is RoHS compliance and which countries require it?",
    "歐盟 REACH 法規對化學品的要求是什麼？",
]
