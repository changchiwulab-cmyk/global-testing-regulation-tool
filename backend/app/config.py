from pydantic_settings import BaseSettings, SettingsConfigDict
from pathlib import Path


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=Path(__file__).parent.parent / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_ENV: str = "development"
    DEBUG: bool = True
    ALLOWED_ORIGINS: str = "http://localhost:3000"

    DATABASE_URL: str = "sqlite:///./data/regulations.db"

    PINECONE_API_KEY: str = ""
    PINECONE_INDEX_NAME: str = "global-regulations"

    ANTHROPIC_API_KEY: str = ""
    CLAUDE_MODEL: str = "claude-sonnet-4-6"
    AI_MAX_TOKENS: int = 1024
    AI_CONTEXT_DOCS: int = 8

    REPORTS_OUTPUT_DIR: str = "./data/exports"
    REPORT_RETENTION_HOURS: int = 24

    @property
    def allowed_origins_list(self) -> list[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",")]

    @property
    def reports_output_dir_abs(self) -> Path:
        """Absolute path to the exports directory, resolved from backend root."""
        p = Path(self.REPORTS_OUTPUT_DIR)
        if p.is_absolute():
            return p
        # Strip leading ./ and resolve relative to the backend directory
        rel = self.REPORTS_OUTPUT_DIR.lstrip("./")
        return Path(__file__).parent.parent / rel


settings = Settings()
