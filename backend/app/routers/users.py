from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth import require_telegram_user
from app.database import get_db
from app.models import ImportantDate, User
from app.schemas.user import ImportantDateCreate, ImportantDateOut, UserOut

router = APIRouter(prefix="/api", tags=["users"])


async def get_or_create_user(tg_user: dict, db: AsyncSession) -> User:
    result = await db.execute(select(User).where(User.telegram_id == tg_user["id"]))
    user = result.scalar_one_or_none()
    if not user:
        user = User(telegram_id=tg_user["id"])
        db.add(user)
        await db.flush()
    user.username = tg_user.get("username")
    user.first_name = tg_user.get("first_name")
    user.last_name = tg_user.get("last_name")
    user.photo_url = tg_user.get("photo_url")
    return user


@router.post("/me", response_model=UserOut)
async def sync_me(tg_user: dict = Depends(require_telegram_user), db: AsyncSession = Depends(get_db)):
    user = await get_or_create_user(tg_user, db)
    await db.commit()
    await db.refresh(user)
    return user


@router.get("/important-dates", response_model=list[ImportantDateOut])
async def list_important_dates(
    tg_user: dict = Depends(require_telegram_user),
    db: AsyncSession = Depends(get_db),
):
    user = await get_or_create_user(tg_user, db)
    await db.commit()
    result = await db.execute(
        select(ImportantDate)
        .where(ImportantDate.user_id == user.id)
        .order_by(ImportantDate.month, ImportantDate.day, ImportantDate.id)
    )
    return result.scalars().all()


@router.post("/important-dates", response_model=ImportantDateOut)
async def create_important_date(
    data: ImportantDateCreate,
    tg_user: dict = Depends(require_telegram_user),
    db: AsyncSession = Depends(get_db),
):
    if not data.label.strip():
        raise HTTPException(400, "Date label is required")
    if data.month < 1 or data.month > 12 or data.day < 1 or data.day > 31:
        raise HTTPException(400, "Invalid date")
    user = await get_or_create_user(tg_user, db)
    entry = ImportantDate(
        user_id=user.id,
        label=data.label.strip(),
        month=data.month,
        day=data.day,
    )
    db.add(entry)
    await db.commit()
    await db.refresh(entry)
    return entry


@router.delete("/important-dates/{date_id}")
async def delete_important_date(
    date_id: int,
    tg_user: dict = Depends(require_telegram_user),
    db: AsyncSession = Depends(get_db),
):
    user = await get_or_create_user(tg_user, db)
    result = await db.execute(
        select(ImportantDate).where(ImportantDate.id == date_id, ImportantDate.user_id == user.id)
    )
    entry = result.scalar_one_or_none()
    if not entry:
        raise HTTPException(404, "Important date not found")
    await db.delete(entry)
    await db.commit()
    return {"ok": True}
