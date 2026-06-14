from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models import ShopInfoBlock
from app.schemas.admin import InfoBlockOut

router = APIRouter(prefix="/api/info", tags=["info"])


@router.get("", response_model=list[InfoBlockOut])
async def list_info_blocks(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ShopInfoBlock)
        .where(ShopInfoBlock.key != "delivery")
        .order_by(ShopInfoBlock.id)
    )
    return result.scalars().all()
