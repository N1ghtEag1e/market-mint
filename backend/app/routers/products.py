import json
import aiofiles
import os
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.auth import require_admin
from app.database import get_db
from app.config import settings
from app.models import Product, Category
from app.schemas.product import ProductOut, ProductCreate, ProductUpdate

router = APIRouter(prefix="/api/products", tags=["products"])

UPLOAD_DIR = settings.upload_dir
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.get("", response_model=list[ProductOut])
async def list_products(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Product)
        .options(selectinload(Product.category), selectinload(Product.care_profile))
        .order_by(Product.purchase_count.desc(), Product.id)
    )
    return result.scalars().all()


@router.get("/featured", response_model=dict)
async def featured_products(db: AsyncSession = Depends(get_db)):
    """Returns top sellers, new arrivals, and promos for the home feed."""
    base = select(Product).options(
        selectinload(Product.category),
        selectinload(Product.care_profile),
    ).where(Product.is_hidden == False)

    top = await db.execute(base.order_by(Product.purchase_count.desc()).limit(6))
    new = await db.execute(base.where(Product.is_new == True).limit(6))
    promo = await db.execute(base.where(Product.is_promo == True).limit(6))

    return {
        "top_sellers": [ProductOut.model_validate(p) for p in top.scalars()],
        "new_arrivals": [ProductOut.model_validate(p) for p in new.scalars()],
        "promos": [ProductOut.model_validate(p) for p in promo.scalars()],
    }


@router.get("/{product_id}", response_model=ProductOut)
async def get_product(product_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Product)
        .options(selectinload(Product.category), selectinload(Product.care_profile))
        .where(Product.id == product_id)
    )
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(404, "Product not found")
    return product


@router.post("", response_model=ProductOut)
async def create_product(
    data: ProductCreate,
    db: AsyncSession = Depends(get_db),
    _admin_id: int = Depends(require_admin),
):
    product = Product(**data.model_dump())
    db.add(product)
    await db.commit()
    await db.refresh(product, ["category"])
    return product


@router.put("/{product_id}", response_model=ProductOut)
async def update_product(
    product_id: int,
    data: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    _admin_id: int = Depends(require_admin),
):
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(404)
    for k, v in data.model_dump(exclude_unset=True).items():
        setattr(product, k, v)
    await db.commit()
    await db.refresh(product, ["category"])
    return product


@router.delete("/{product_id}")
async def delete_product(
    product_id: int,
    db: AsyncSession = Depends(get_db),
    _admin_id: int = Depends(require_admin),
):
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(404)
    await db.delete(product)
    await db.commit()
    return {"ok": True}


@router.post("/upload-image")
async def upload_image(file: UploadFile = File(...), _admin_id: int = Depends(require_admin)):
    ext = os.path.splitext(file.filename or "")[1].lower() or ".jpg"
    filename = f"{os.urandom(8).hex()}{ext}"
    path = os.path.join(UPLOAD_DIR, filename)
    async with aiofiles.open(path, "wb") as f:
        await f.write(await file.read())
    return {"url": f"/uploads/{filename}"}
