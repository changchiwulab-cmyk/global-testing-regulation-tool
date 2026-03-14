import pytest
from app.scrapers.domain_mapper import map_title_to_domain

class TestMapTitleToDomain:
    def test_returns_string(self):
        assert isinstance(map_title_to_domain("商品安全"), str)

    def test_product_safety_keywords(self):
        cases = [
            ("商品安全驗證及管理辦法", "PRODUCT_SAFETY"),
            ("電器商品安全管理辦法", "PRODUCT_SAFETY"),
            ("玩具安全規定", "PRODUCT_SAFETY"),
            ("商品標示法", "PRODUCT_SAFETY"),
            ("CNS國家標準", "PRODUCT_SAFETY"),
        ]
        for title, expected in cases:
            assert map_title_to_domain(title) == expected, f"Failed for: {title}"

    def test_env_chemical_keywords(self):
        cases = [
            ("有害物質限制管理辦法", "ENV_CHEMICAL"),
            ("化學品管理法", "ENV_CHEMICAL"),
            ("廢棄物清理法", "ENV_CHEMICAL"),
            ("環境保護相關規定", "ENV_CHEMICAL"),
        ]
        for title, expected in cases:
            assert map_title_to_domain(title) == expected, f"Failed for: {title}"

    def test_food_medical_keywords(self):
        cases = [
            ("食品安全衛生管理法", "FOOD_MEDICAL"),
            ("藥品管理規定", "FOOD_MEDICAL"),
            ("醫療器材法規", "FOOD_MEDICAL"),
        ]
        for title, expected in cases:
            assert map_title_to_domain(title) == expected, f"Failed for: {title}"

    def test_company_reg_keywords(self):
        cases = [
            ("公司法", "COMPANY_REG"),
            ("商業登記法", "COMPANY_REG"),
        ]
        for title, expected in cases:
            assert map_title_to_domain(title) == expected, f"Failed for: {title}"

    def test_unknown_defaults_to_product_safety(self):
        assert map_title_to_domain("完全無法分類的法規名稱XYZ") == "PRODUCT_SAFETY"

    def test_empty_string_defaults(self):
        assert map_title_to_domain("") == "PRODUCT_SAFETY"
