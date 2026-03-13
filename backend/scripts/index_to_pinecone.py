#!/usr/bin/env python3
"""Embed regulations and upsert to Pinecone vector index."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlmodel import Session, select
from pinecone import Pinecone
from app.database import engine
from app.models import Regulation
from app.config import settings


def build_text(reg: Regulation) -> str:
    parts = [
        f"Title: {reg.title_en}",
        f"Country: {reg.country_id}",
        f"Domain: {reg.domain_code}",
        f"Certification: {reg.certification_code or 'N/A'}",
        f"Regulation Code: {reg.regulation_code or 'N/A'}",
        f"Issuing Body: {reg.issuing_body or 'N/A'}",
    ]
    if reg.summary_en:
        parts.append(f"Summary: {reg.summary_en}")
    if reg.requirements_en:
        parts.append(f"Requirements: {reg.requirements_en}")
    if reg.typical_timeline_days:
        parts.append(f"Timeline: {reg.typical_timeline_days} days")
    if reg.estimated_cost_usd:
        parts.append(f"Cost: approximately ${reg.estimated_cost_usd:,.0f} USD")
    return "\n".join(parts)


def main():
    pc = Pinecone(api_key=settings.PINECONE_API_KEY)
    index = pc.Index(settings.PINECONE_INDEX_NAME)

    with Session(engine) as session:
        regulations = session.exec(select(Regulation)).all()
        print(f"Found {len(regulations)} regulations to index")

        batch_size = 20
        for i in range(0, len(regulations), batch_size):
            batch = regulations[i:i + batch_size]
            records = []
            for reg in batch:
                text = build_text(reg)
                records.append({
                    "_id": f"reg-{reg.id}",
                    "text": text,
                    "regulation_id": reg.id,
                    "country_id": reg.country_id,
                    "domain_code": reg.domain_code,
                    "certification_code": reg.certification_code or "",
                    "title_en": reg.title_en,
                })

            index.upsert_records("regulations", records)
            # Update pinecone_id in DB
            for reg in batch:
                reg.pinecone_id = f"reg-{reg.id}"
            session.commit()
            print(f"  Indexed batch {i // batch_size + 1} ({len(batch)} records)")

    print("Done! All regulations indexed to Pinecone.")


if __name__ == "__main__":
    main()
