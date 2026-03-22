from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://vulnscout:vulnscout_password@localhost:5432/vulnscout"
    REDIS_URL: str = "redis://localhost:6379/0"
    SECRET_KEY: str = "supersecretkey123"
    SUPABASE_URL: Optional[str] = None
    SUPABASE_ANON_KEY: Optional[str] = None
    GEMINI_API_KEY: Optional[str] = None
    MAX_SCANS_PER_DAY: int = 10
    SCAN_WORKSPACE: str = "/tmp/vulnscout_scans"
    CODE_RETENTION_HOURS: int = 24

    class Config:
        env_file = ".env"


settings = Settings()
