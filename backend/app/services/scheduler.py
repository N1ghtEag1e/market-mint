from datetime import datetime
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.database import async_session_maker
from app.models import ImportantDate, User, Product
from app.config import settings

scheduler = AsyncIOScheduler()

DAY_NAMES = ["воскресенье", "понедельник", "вторник", "среду", "четверг", "пятницу", "субботу"]


async def check_reminders():
    from app.bot import bot
    now = datetime.now()
    target = datetime(now.year, now.month, now.day)

    # Find dates that are 2 days away
    import datetime as dt
    remind_date = (dt.date.today() + dt.timedelta(days=2))
    t_month, t_day = remind_date.month, remind_date.day
    day_name = DAY_NAMES[remind_date.weekday() + 1 if remind_date.weekday() < 6 else 0]

    async with async_session_maker() as db:
        result = await db.execute(
            select(ImportantDate)
            .options(selectinload(ImportantDate.user))
            .where(ImportantDate.month == t_month, ImportantDate.day == t_day)
        )
        dates = result.scalars().all()

        prods_result = await db.execute(
            select(Product).where(Product.is_hidden == False, Product.stock > 0).limit(20)
        )
        available = prods_result.scalars().all()

    year = now.year
    for entry in dates:
        if year in (entry.notified_years or []):
            continue
        if not entry.user or not entry.user.telegram_id:
            continue

        import random
        picks = random.sample(available, min(3, len(available)))
        picks_text = "\n".join(
            f"{i+1}. 🌷 <b>{p.name}</b> — от {p.min_price:,} ₽"
            for i, p in enumerate(picks)
        ) or "Загляните в каталог — менеджер поможет выбрать."

        text = (
            f"🌷 <b>{entry.user.first_name or 'Привет'}!</b>\n\n"
            f"В <b>{day_name}</b> — <b>{entry.label}</b>. Не забудь порадовать цветами!\n\n"
            f"<b>Идеи специально для тебя:</b>\n{picks_text}"
        )
        kb = {
            "inline_keyboard": [[{
                "text": f"🌷 Открыть {settings.shop_name}",
                "web_app": {"url": f"{settings.webapp_url}/index.html"}
            }]]
        }
        try:
            await bot.send_message(
                entry.user.telegram_id, text,
                parse_mode="HTML", reply_markup=kb
            )
        except Exception as e:
            print(f"Reminder error [{entry.user.telegram_id}]: {e}")

        entry.notified_years = [*(entry.notified_years or []), year]

    async with async_session_maker() as db:
        for entry in dates:
            await db.merge(entry)
        await db.commit()


def start_scheduler():
    scheduler.add_job(check_reminders, "cron", hour=10, minute=0)
    scheduler.start()
