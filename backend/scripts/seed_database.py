#!/usr/bin/env python3
"""Load JSON seed data into the SQLite database."""
import sys
import json
from datetime import date
from pathlib import Path

# Add parent to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlmodel import Session
from app.database import create_db_and_tables, engine
from app.models import Country, Domain, Regulation


COUNTRIES = [
    {"id": "USA", "name_en": "United States", "name_zh": "美國", "flag_emoji": "🇺🇸", "region": "North America", "currency": "USD"},
    {"id": "EU",  "name_en": "European Union", "name_zh": "歐盟", "flag_emoji": "🇪🇺", "region": "Europe", "currency": "EUR"},
    {"id": "JPN", "name_en": "Japan", "name_zh": "日本", "flag_emoji": "🇯🇵", "region": "Asia Pacific", "currency": "JPY"},
    {"id": "CHN", "name_en": "China", "name_zh": "中國", "flag_emoji": "🇨🇳", "region": "Asia Pacific", "currency": "CNY"},
    {"id": "TWN", "name_en": "Taiwan",  "name_zh": "台灣", "flag_emoji": "🇹🇼", "region": "Asia-Pacific", "currency": "TWD"},
    {"id": "VNM", "name_en": "Vietnam", "name_zh": "越南", "flag_emoji": "🇻🇳", "region": "Southeast Asia", "currency": "VND"},
]

DOMAINS = [
    {"code": "PRODUCT_SAFETY", "name_en": "Product Safety Certification", "name_zh": "產品安全認證",
     "description": "Safety certifications required for products (CE, FCC, UL, PSE, CCC, etc.)", "icon": "shield"},
    {"code": "FOOD_MEDICAL",   "name_en": "Food & Medical Testing",       "name_zh": "食品/醫療檢測",
     "description": "Regulatory requirements for food and medical products", "icon": "medical"},
    {"code": "ENV_CHEMICAL",   "name_en": "Environmental & Chemical",     "name_zh": "環境/化學檢測",
     "description": "Environmental and chemical substance regulations (RoHS, REACH, TSCA)", "icon": "leaf"},
    {"code": "COMPANY_REG",    "name_en": "Company Registration",         "name_zh": "公司設立合規",
     "description": "Legal entity establishment requirements for each country", "icon": "building"},
    {"code": "ESG_REPORTING",  "name_en": "ESG Disclosure & Reporting",   "name_zh": "ESG 揭露與報告",
     "description": "Sustainability reporting, TCFD, supply chain due diligence, and ESG disclosure mandates", "icon": "chart"},
]

SEED_DIR = Path(__file__).parent.parent / "data" / "seed"
SEED_FILES = [
    "usa_regulations.json",
    "eu_regulations.json",
    "japan_regulations.json",
    "china_regulations.json",
    "twn_regulations.json",
    "twn_esg_regulations.json",
    "twn_testing_equipment_regulations.json",
    "vnm_regulations.json",
]


def main():
    print("Creating database tables...")
    create_db_and_tables()

    with Session(engine) as session:
        # Seed countries
        print("Seeding countries...")
        for c in COUNTRIES:
            existing = session.get(Country, c["id"])
            if not existing:
                session.add(Country(**c))
        session.commit()

        # Seed domains
        print("Seeding domains...")
        from sqlmodel import select
        for d in DOMAINS:
            existing = session.exec(
                select(Domain).where(Domain.code == d["code"])
            ).first()
            if not existing:
                session.add(Domain(**d))
        session.commit()

        # Seed regulations
        print("Seeding regulations...")
        total = 0
        for filename in SEED_FILES:
            path = SEED_DIR / filename
            if not path.exists():
                print(f"  Skipping {filename} (not found)")
                continue
            data = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                # wrapper format: {"country": {...}, "regulations": [...]}
                country_id = data.get("country", {}).get("id")
                regs_list = data.get("regulations", [])
            else:
                # flat list format (USA/EU/JPN/CHN files)
                country_id = None
                regs_list = data

            for item in regs_list:
                # Inject country_id from wrapper when not present in item
                if country_id and not item.get("country_id"):
                    item["country_id"] = country_id
                # JSON-encode any list fields so SQLite receives strings
                item["esg_tags"] = json.dumps(item.get("esg_tags") or [])
                if isinstance(item.get("required_documents"), list):
                    item["required_documents"] = json.dumps(item["required_documents"])
                if item.get("last_verified_date"):
                    item["last_verified_date"] = date.fromisoformat(item["last_verified_date"])
                reg = Regulation(**item)
                session.add(reg)
                total += 1
            print(f"  Loaded {len(regs_list)} from {filename}")
        session.commit()
        print(f"\nDone! {total} regulations seeded.")


if __name__ == "__main__":
    main()
