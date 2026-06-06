from aiogram import Router, F
from aiogram.filters import Command
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from aiogram.types import CallbackQuery, Message, ReplyKeyboardMarkup, KeyboardButton, ReplyKeyboardRemove

from app.config import settings
from app.database import async_session_maker
from app.models import Product, Category
from sqlalchemy import select

router = Router()


def is_admin(user_id: int) -> bool:
    return user_id in settings.admin_ids_list


def admin_keyboard() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[
            [KeyboardButton(text="➕ Добавить товар")],
            [KeyboardButton(text="📦 Список товаров")],
            [KeyboardButton(text="❌ Выйти из режима админа")],
        ],
        resize_keyboard=True,
    )


class AddProduct(StatesGroup):
    name = State()
    description = State()
    price = State()
    stock = State()
    category = State()
    image = State()


@router.message(Command("admin"))
async def admin_menu(message: Message):
    if not is_admin(message.from_user.id):
        await message.answer("Нет доступа к управлению магазином.")
        return
    await message.answer("🛠 <b>Управление магазинов</b>", reply_markup=admin_keyboard())


@router.callback_query(F.data == "admin:menu")
async def admin_menu_callback(callback: CallbackQuery):
    if not callback.from_user or not is_admin(callback.from_user.id):
        await callback.answer("Нет доступа", show_alert=True)
        return
    await callback.message.answer("🛠 <b>Управление магазинов</b>", reply_markup=admin_keyboard())
    await callback.answer()


@router.message(F.text == "➕ Добавить товар")
async def start_add_product(message: Message, state: FSMContext):
    if not is_admin(message.from_user.id):
        return
    await message.answer("Введите <b>название</b> товара:", reply_markup=ReplyKeyboardRemove())
    await state.set_state(AddProduct.name)


@router.message(AddProduct.name)
async def add_name(message: Message, state: FSMContext):
    await state.update_data(name=message.text)
    await message.answer("Введите <b>описание</b> товара (или /skip):")
    await state.set_state(AddProduct.description)


@router.message(AddProduct.description)
async def add_description(message: Message, state: FSMContext):
    desc = None if message.text == "/skip" else message.text
    await state.update_data(description=desc)
    await message.answer("Введите <b>цену</b> в рублях (число):")
    await state.set_state(AddProduct.price)


@router.message(AddProduct.price)
async def add_price(message: Message, state: FSMContext):
    try:
        price = int(message.text)
    except ValueError:
        await message.answer("Введите целое число, например: 2990")
        return
    await state.update_data(variants=[{"qty": 1, "price": price}])
    await message.answer("Введите количество в наличии:")
    await state.set_state(AddProduct.stock)


@router.message(AddProduct.stock)
async def add_stock(message: Message, state: FSMContext):
    try:
        stock = int(message.text)
    except ValueError:
        await message.answer("Введите целое число")
        return
    await state.update_data(stock=stock)
    await message.answer("Отправьте <b>фото</b> товара (или /skip):")
    await state.set_state(AddProduct.image)


@router.message(AddProduct.image)
async def add_image(message: Message, state: FSMContext):
    image_url = None
    if message.photo:
        image_url = f"tg_file:{message.photo[-1].file_id}"
    data = await state.get_data()
    async with async_session_maker() as db:
        product = Product(
            name=data["name"],
            description=data.get("description"),
            variants=data.get("variants", []),
            images=[image_url] if image_url else [],
            stock=data.get("stock", 0),
        )
        db.add(product)
        await db.commit()
    await state.clear()
    await message.answer(
        f"✅ Товар <b>{data['name']}</b> добавлен!\n\n"
        "Редактировать товары и категории удобнее через веб-админку.",
        reply_markup=ReplyKeyboardRemove(),
    )


@router.message(F.text == "📦 Список товаров")
async def list_products(message: Message):
    if not is_admin(message.from_user.id):
        return
    async with async_session_maker() as db:
        result = await db.execute(select(Product).order_by(Product.id))
        products = result.scalars().all()
    if not products:
        await message.answer("Товаров пока нет.")
        return
    lines = [f"{p.id}. <b>{p.name}</b> — {p.min_price:,} ₽ (остаток: {p.stock})" for p in products]
    await message.answer("\n".join(lines))


@router.message(F.text == "❌ Выйти из режима админа")
async def exit_admin(message: Message):
    await message.answer("Вышел из режима администратора.", reply_markup=ReplyKeyboardRemove())
