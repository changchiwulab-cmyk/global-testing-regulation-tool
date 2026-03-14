"""Map a regulation title (Chinese) to a project domain code."""

_DOMAIN_RULES: list[tuple[str, list[str]]] = [
    ("FOOD_MEDICAL", [
        "食品", "藥品", "醫療", "衛生", "健康食品", "醫藥",
    ]),
    ("ENV_CHEMICAL", [
        "有害物質", "化學品", "廢棄物", "環境", "污染", "毒性",
        "RoHS", "REACH",
    ]),
    ("COMPANY_REG", [
        "公司法", "商業登記", "公司登記", "設立登記",
    ]),
    ("PRODUCT_SAFETY", [
        "商品", "產品", "安全", "驗證", "標示", "CNS", "國家標準",
        "電器", "玩具", "電磁", "機械", "防爆",
    ]),
]

_DEFAULT_DOMAIN = "PRODUCT_SAFETY"


def map_title_to_domain(title: str) -> str:
    """Return the best-matching domain code for a regulation title.

    Checks domain rules in priority order. Returns PRODUCT_SAFETY as default
    since BSMI primarily handles product safety certifications.
    """
    for domain_code, keywords in _DOMAIN_RULES:
        for kw in keywords:
            if kw in title:
                return domain_code
    return _DEFAULT_DOMAIN
