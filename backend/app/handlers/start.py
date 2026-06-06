from aiogram import F, Router
from aiogram.filters import CommandStart
from aiogram.types import (
    InlineKeyboardButton,
    InlineKeyboardMarkup,
    KeyboardButton,
    Message,
    ReplyKeyboardMarkup,
    WebAppInfo,
)

from app.config import settings
from app.database import async_session_maker
from app.models import User
from sqlalchemy import select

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
    contact_kb = ReplyKeyboardMarkup(
        keyboard=[[KeyboardButton(text="📱 Поделиться телефоном", request_contact=True)]],
        resize_keyboard=True,
        one_time_keyboard=True,
    )
    await message.answer(
        "Чтобы ускорить оформление заказов, можно поделиться телефоном.",
        reply_markup=contact_kb,
    )


@router.message(F.contact)
async def save_contact(message: Message):
    if not message.from_user or not message.contact:
        return
    if message.contact.user_id and message.contact.user_id != message.from_user.id:
        await message.answer("Можно сохранить только ваш собственный контакт.")
        return
    async with async_session_maker() as db:
        result = await db.execute(select(User).where(User.telegram_id == message.from_user.id))
        user = result.scalar_one_or_none()
        if not user:
            user = User(telegram_id=message.from_user.id)
            db.add(user)
            await db.flush()
        user.username = message.from_user.username
        user.first_name = message.from_user.first_name
        user.last_name = message.from_user.last_name
        user.phone = message.contact.phone_number
        await db.commit()
    await message.answer("Телефон сохранён. Теперь оформление заказа будет быстрее.")
