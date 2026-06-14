import asyncio
from contextlib import asynccontextmanager

from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from aiogram.types import MenuButtonWebApp, Update, WebAppInfo
import os

from app.config import settings
from app.bot import bot, dp
from app.handlers import start, admin
from app.routers import admin as admin_api, categories, info, orders, products, users
from app.services.bootstrap import create_tables_and_seed
from app.services.scheduler import start_scheduler


@asynccontextmanager
async def lifespan(app: FastAPI):
    await create_tables_and_seed()
    dp.include_router(start.router)
    dp.include_router(admin.router)
    start_scheduler()
    await bot.set_chat_menu_button(
        menu_button=MenuButtonWebApp(
            text="Open",
            web_app=WebAppInfo(url=f"{settings.webapp_url}/index.html"),
        )
    )
    if settings.bot_mode == "webhook":
        if not settings.webhook_url:
            raise RuntimeError("WEBHOOK_URL is required when BOT_MODE=webhook")
        await bot.set_webhook(
            settings.webhook_url,
            secret_token=settings.webhook_secret,
            drop_pending_updates=False,
        )
    else:
        asyncio.create_task(dp.start_polling(bot))
    yield
    await bot.session.close()


app = FastAPI(title=settings.shop_name, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(products.router)
app.include_router(categories.router)
app.include_router(info.router)
app.include_router(orders.router)
app.include_router(users.router)
app.include_router(admin_api.router)

# Serve uploaded images
os.makedirs(settings.upload_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.upload_dir), name="uploads")


@app.get("/health")
async def health():
    return {"status": "ok", "shop": settings.shop_name}


@app.post(settings.webhook_path)
async def telegram_webhook(
    update: dict,
    x_telegram_bot_api_secret_token: str | None = Header(default=None),
):
    if settings.webhook_secret and x_telegram_bot_api_secret_token != settings.webhook_secret:
        raise HTTPException(403, "Invalid webhook secret")
    telegram_update = Update.model_validate(update, context={"bot": bot})
    await dp.feed_update(bot, telegram_update)
    return {"ok": True}
