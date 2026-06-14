from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.auth import require_admin
from app.database import get_db
from app.models import CareProfile, Category, Product, ShopInfoBlock
from app.schemas.admin import CareProfileOut, InfoBlockOut, InfoBlockUpdate
from app.schemas.category import CategoryCreate, CategoryOut
from app.schemas.product import ProductCreate, ProductOut, ProductUpdate

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin)])


@router.get("/dashboard")
async def dashboard(db: AsyncSession = Depends(get_db)):
    products = await db.execute(select(Product))
    categories = await db.execute(select(Category))
    return {
        "products": len(products.scalars().all()),
        "categories": len(categories.scalars().all()),
    }


@router.get("/products", response_model=list[ProductOut])
async def admin_products(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Product)
        .options(selectinload(Product.category), selectinload(Product.care_profile))
        .order_by(Product.id.desc())
    )
    return result.scalars().all()


@router.post("/products", response_model=ProductOut)
async def admin_create_product(data: ProductCreate, db: AsyncSession = Depends(get_db)):
    product = Product(**data.model_dump())
    db.add(product)
    await db.commit()
    await db.refresh(product, ["category", "care_profile"])
    return product


@router.put("/products/{product_id}", response_model=ProductOut)
async def admin_update_product(product_id: int, data: ProductUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(404, "Product not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(product, key, value)
    await db.commit()
    await db.refresh(product, ["category", "care_profile"])
    return product


@router.delete("/products/{product_id}")
async def admin_delete_product(product_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(404, "Product not found")
    await db.delete(product)
    await db.commit()
    return {"ok": True}


@router.get("/categories", response_model=list[CategoryOut])
async def admin_categories(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Category).order_by(Category.id))
    return result.scalars().all()


@router.post("/categories", response_model=CategoryOut)
async def admin_create_category(data: CategoryCreate, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(Category).where(Category.slug == data.slug))
    if existing.scalar_one_or_none():
        raise HTTPException(409, "Category slug already exists")
    category = Category(**data.model_dump())
    db.add(category)
    await db.commit()
    await db.refresh(category)
    return category


@router.delete("/categories/{category_id}")
async def admin_delete_category(category_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Category).where(Category.id == category_id))
    category = result.scalar_one_or_none()
    if not category:
        raise HTTPException(404, "Category not found")
    await db.delete(category)
    await db.commit()
    return {"ok": True}


@router.get("/care-profiles", response_model=list[CareProfileOut])
async def care_profiles(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CareProfile).order_by(CareProfile.is_bouquet.desc(), CareProfile.name))
    return result.scalars().all()


@router.get("/info", response_model=list[InfoBlockOut])
async def info_blocks(db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(ShopInfoBlock)
        .where(ShopInfoBlock.key != "delivery")
        .order_by(ShopInfoBlock.id)
    )
    return result.scalars().all()


@router.put("/info/{block_id}", response_model=InfoBlockOut)
async def update_info_block(block_id: int, data: InfoBlockUpdate, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ShopInfoBlock).where(ShopInfoBlock.id == block_id))
    block = result.scalar_one_or_none()
    if not block:
        raise HTTPException(404, "Info block not found")
    block.title = data.title
    block.content = data.content
    block.image_url = data.image_url
    await db.commit()
    await db.refresh(block)
    return block
