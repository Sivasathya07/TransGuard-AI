from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    SECRET_KEY: str = "supersecretkey1234567890abcdef"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours
    DATABASE_URL: str = "sqlite:///./transformer_monitor.db"

    class Config:
        env_file = ".env"
        extra = "ignore"
        # Prevent .env from overriding DATABASE_URL with a postgres URL
        env_ignore_empty = True

settings = Settings(DATABASE_URL="sqlite:///./transformer_monitor.db")
