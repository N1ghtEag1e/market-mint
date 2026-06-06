from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Bot
    bot_token: str = "REPLACE_ME"
    admin_ids: str = "852610046"
    webapp_url: str = "https://example.com"
    shop_name: str = "Название"
    bot_mode: str = "polling"
    webhook_url: str | None = None
    webhook_path: str = "/bot/webhook"
    webhook_secret: str | None = None

    # Database
    database_url: str = "postgresql+asyncpg://user:pass@db:5432/venikoff"

    # Redis
    redis_url: str = "redis://redis:6379/0"

    # Server
    api_host: str = "0.0.0.0"
    api_port: int = 8000
    upload_dir: str = "/app/uploads"

    class Config:
        env_file = ".env"
        extra = "ignore"

    @property
    def admin_ids_list(self) -> list[int]:
        ids: list[int] = []
        for raw_id in self.admin_ids.split(","):
            raw_id = raw_id.strip()
            if not raw_id:
                continue
            try:
                ids.append(int(raw_id))
            except ValueError:
                continue
        return ids


settings = Settings()
