from aiogram import Router
from aiogram.filters import CommandStart
from aiogram.types import Message, InlineKeyboardMarkup, InlineKeyboardButton, WebAppInfo

from app.config import settings

router = Router()


@router.message(CommandStart())
async def cmd_start(message: Message):
    buttons = [[
        InlineKeyboardButton(
            text=f"🌷 Открыть {settings.shop_name}",
            web_app=WebAppInfo(url=f"{settings.webapp_url}/index.html"),
        )
    ]]
    if message.from_user and message.from_user.id in settings.admin_ids_list:
        buttons.append([InlineKeyboardButton(
            text="🛠 Управление магазинов",
            web_app=WebAppInfo(url=f"{settings.webapp_url}/index.html?admin=1"),
        )])
    kb = InlineKeyboardMarkup(inline_keyboard=buttons)
    await message.answer(
        f"Добро пожаловать в <b>{settings.shop_name}</b>! 🌷\n\n"
        "Нажмите кнопку ниже, чтобы открыть магазин.",
        reply_markup=kb,
    )
