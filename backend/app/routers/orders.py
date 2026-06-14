from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.database import get_db
from app.models import Order, OrderItem, Product, User
from app.schemas.order import OrderCreate, OrderOut
from app.config import settings

router = APIRouter(prefix="/api/orders", tags=["orders"])


NON_STOCK_PRODUCT_TYPES = {"service", "info_card"}


def tracks_stock(product: Product) -> bool:
    return product.product_type not in NON_STOCK_PRODUCT_TYPES


@router.post("", response_model=OrderOut)
async def create_order(data: OrderCreate, db: AsyncSession = Depends(get_db)):
    # Stock check
    stock_products: dict[int, Product] = {}
    needed_by_product: dict[int, int] = {}
    for item in data.items:
        result = await db.execute(select(Product).where(Product.id == item.product_id))
        product = result.scalar_one_or_none()
        if not product:
            raise HTTPException(400, f"Product {item.product_id} not found")
        stock_products[item.product_id] = product
        needed_by_product[item.product_id] = needed_by_product.get(item.product_id, 0) + item.quantity * item.unit_qty

    for product_id, needed in needed_by_product.items():
        product = stock_products[product_id]
        if not tracks_stock(product):
            continue
        if product.stock < needed:
            raise HTTPException(400, f"Not enough stock: {product.name}")

    # Deduct stock and increment purchase_count
    depleted_products = []
    for product_id, needed in needed_by_product.items():
        product = stock_products[product_id]
        if not tracks_stock(product):
            continue
        product.stock -= needed
        if product.stock <= 0:
            product.stock = 0
            product.is_hidden = True
            depleted_products.append(product.name)
    for item in data.items:
        stock_products[item.product_id].purchase_count += item.quantity

    # Find or create user
    user = None
    if data.telegram_id:
        result = await db.execute(select(User).where(User.telegram_id == data.telegram_id))
        user = result.scalar_one_or_none()
        if not user:
            user = User(telegram_id=data.telegram_id)
            db.add(user)
            await db.flush()

    order = Order(
        user_id=user.id if user else None,
        telegram_id=data.telegram_id,
        full_name=data.full_name,
        phone=data.phone,
        address=data.address,
        delivery_date=data.delivery_date,
        delivery_slot=data.delivery_slot,
        is_gift=data.is_gift,
        recipient_name=data.recipient_name,
        recipient_phone=data.recipient_phone,
        total=data.total,
    )
    db.add(order)
    await db.flush()

    for item in data.items:
        db.add(OrderItem(
            order_id=order.id,
            product_id=item.product_id,
            product_name=item.product_name,
            quantity=item.quantity,
            price=item.price,
        ))

    await db.commit()
    await db.refresh(order)

    # Notify admins via bot (imported lazily to avoid circular import)
    try:
        from app.bot import bot
        items_text = "\n".join(
            f"🌷 <b>{i.product_name}</b> × {i.quantity} = {i.price:,} ₽"
            for i in data.items
        )
        recipient_block = (
            f"\n🎁 <b>Получатель:</b> {data.recipient_name}\n"
            f"📞 {data.recipient_phone}"
        ) if data.is_gift else ""
        msg = (
            f"🚨 <b>Новый заказ #{order.id}</b>\n\n"
            f"👤 {data.full_name or '—'}\n"
            f"📞 <code>{data.phone}</code>\n"
            f"📍 {data.address or '—'}\n"
            f"📅 {data.delivery_date or '—'} · {data.delivery_slot or '—'}"
            f"{recipient_block}\n\n"
            f"{items_text}\n\n"
            f"💰 <b>Итого: {data.total:,} ₽</b>"
        )
        for admin_id in settings.admin_ids_list:
            await bot.send_message(admin_id, msg, parse_mode="HTML")
        for product_name in depleted_products:
            depleted_msg = (
                f"⚠️ <b>Товар закончился</b>\n\n"
                f"{product_name} скрыт из каталога автоматически."
            )
            for admin_id in settings.admin_ids_list:
                await bot.send_message(admin_id, depleted_msg, parse_mode="HTML")
    except Exception as e:
        print(f"Admin notify error: {e}")

    return order
