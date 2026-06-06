from pydantic import BaseModel


class OrderItemIn(BaseModel):
    product_id: int
    product_name: str
    quantity: int
    price: int
    unit_qty: int = 1


class OrderCreate(BaseModel):
    telegram_id: int | None = None
    full_name: str | None = None
    phone: str
    address: str | None = None
    delivery_date: str | None = None
    delivery_slot: str | None = None
    is_gift: bool = False
    recipient_name: str | None = None
    recipient_phone: str | None = None
    total: int
    items: list[OrderItemIn]


class OrderOut(BaseModel):
    id: int
    status: str
    total: int

    model_config = {"from_attributes": True}
