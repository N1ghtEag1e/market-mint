from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # Bot
    bot_token: str = "REPLACE_ME"
    admin_ids: str = "123456789"
    webapp_url: str = "https://example.com"
    shop_name: str = "Название"

    # Database
    database_url: str = "postgresql+asyncpg://user:pass@db:5432/venikoff"

    # Redis
    redis_url: str = "redis://redis:6379/0"

    # Server
    api_host: str = "0.0.0.0"
    api_port: int = 8000

    class Config:
        env_file = ".env"
        extra = "ignore"

    @property
    def admin_ids_list(self) -> list[int]:
        return [int(x.strip()) for x in self.admin_ids.split(",") if x.strip()]


settings = Settings()
