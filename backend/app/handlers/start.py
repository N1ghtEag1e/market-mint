from aiogram import Router
from aiogram.filters import CommandStart
from aiogram.types import Message, InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo

from app.config import settings

router = Router()


@router.message(CommandStart())
async def cmd_start(message: Message):
    kb = InlineKeyboardMarkup(inline_keyboard=[[
        InlineKeyboardButton(
            text=f"🌷 Открыть {settings.shop_name}",
            web_app=WebAppInfo(url=f"{settings.webapp_url}/index.html"),
        )
    ]])
    await message.answer(
        f"Добро пожаловать в <b>{settings.shop_name}</b>! 🌷\n\n"
        "Нажмите кнопку ниже, чтобы открыть магазин.",
        reply_markup=kb,
    )
