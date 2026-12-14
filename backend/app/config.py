from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings synchronized with SideLane Nagpur PRD v2.2."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    APP_NAME: str = "SideLane Nagpur API"
    APP_VERSION: str = "0.1.0"
    DATABASE_URL: str = "postgresql+asyncpg://sidelane:sidelane@localhost:5432/sidelane_nagpur"
    JWT_SIGNING_KEY: str = "dev-only-change-in-prod"
    JWT_EXPIRE_MINUTES: int = 720
    SESSION_HASH_SALT: str = "nagpur-daily-rotating-salt-dev"
    DEMO_MODE: bool = True

    OCCUPANCY_HALF_LIFE_MIN: float = 20.0
    OCCUPANCY_STALE_CUTOFF_MIN: float = 30.0
    DRIVER_CHECKIN_TTL_MIN: int = 120
    CIRCUIT_BREAKER_WINDOW_MIN: int = 30
    CIRCUIT_BREAKER_QUARANTINE_MIN: int = 120

    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:3000"


settings = Settings()
