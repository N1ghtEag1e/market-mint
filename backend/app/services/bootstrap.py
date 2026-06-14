import json

from sqlalchemy import inspect, select, text
from sqlalchemy.ext.asyncio import AsyncConnection, AsyncSession

from app.database import Base, async_session_maker, engine
from app.models import CareProfile, Category, Product, ShopInfoBlock


DEFAULT_CATEGORIES = [
    ("Цветы", "🌷", "flowers"),
    ("Техника", "📱", "tech"),
    ("Одежда", "👕", "clothing"),
    ("Услуги", "🧩", "services"),
    ("Прочее", "✨", "other"),
]

FIXED_CATEGORY_SLUGS = {slug for _, _, slug in DEFAULT_CATEGORIES}
SUBCATEGORY_BY_CATEGORY = {
    "flowers": {"flower_bouquet", "flower_stem"},
    "tech": {"tech_phone", "tech_laptop", "tech_accessory"},
    "clothing": {"clothing_outerwear", "clothing_bag", "clothing_accessory"},
    "services": {"service"},
    "other": {"other", "info_card"},
}
DEFAULT_PRODUCT_TYPE_BY_CATEGORY = {
    "flowers": "flower_bouquet",
    "tech": "tech_phone",
    "clothing": "clothing_outerwear",
    "services": "service",
    "other": "other",
}

BEYOND_LIMITS_DESCRIPTION = (
    'В наше время в обиход прошло слово "Нишевый". Мы не отстаём от трендов, '
    "поэтому готовы адаптировать магазин под любой, даже самый нишевый продукт\n\n"
    "Всегда рады сотрудничеству! С уважением, команда Market Mint"
)

DEFAULT_FAQ_ITEMS = [
    {
        "question": "Что значит шаблонные решения?",
        "answer": "У нас есть заготовка в виде магазина, который вы сейчас просматриваете, на основе которой мы собираем готовый продукт именно под вас. Это не значит, что продукт будет урезанным и скучным, это значит, что мы на тратим время на написание базы, а концентрируемся на адаптации под ваш стиль, товары и уникальные функции",
    },
    {
        "question": "Почему вы не продаёте ваши услуги через ваш демо-магазин?",
        "answer": "Мы молодая команда и пока не располагаем всеми необходимыми ресурсами для продажи через собственный продукт. Это планируется ввести при масштабирование",
    },
    {
        "question": "Нужно ли делать что-то самому?",
        "answer": 'В техническом плане - нет. От вас требуется только подробное ТЗ с описанием всех пожеланий, особенностей магазина и работе внутренней инфраструктуры, чтобы мы могли составить для вас персональный план работы. После создания продукта мы можем поддерживать его автономную работу сами, либо полностью передать его вам "под ключ"',
    },
    {
        "question": "Сколько длится разработка продукта?",
        "answer": "Всё зависит от ваших запросов, если они минимальны, то мы справимся за 2-3 дня. В ином случае разработка может занять от 5 до 14 дней, в самых сложных случаях. Точные сроки мы сообщим при составление персонального плана работы",
    },
    {
        "question": "Сколько стоит ваш продукт?",
        "answer": "На этот вопрос мы ответим вам лично, напишите нам и всё узнаете!",
    },
]

DEFAULT_CARE_PROFILES = [
    {
        "name": "Букет",
        "instructions": "Снимите транспортировочную упаковку, обновите срезы и поставьте букет в чистую вазу. Меняйте воду каждый день и держите букет вдали от солнца, батарей и фруктов.",
        "cut_type": "Косой срез 1-2 см под углом 45 градусов",
        "water_temperature": "Прохладная, чистая вода",
        "water_amount": "1/2-2/3 высоты стеблей",
        "is_bouquet": True,
    },
    {
        "name": "Розы",
        "instructions": "Удалите листья ниже уровня воды, обновляйте косой срез ежедневно и используйте чистую прохладную воду. Не ставьте рядом с фруктами и прямым солнцем.",
    },
    {
        "name": "Тюльпаны",
        "instructions": "Тюльпанам нужна прохладная вода и невысокий уровень воды в вазе. Они продолжают расти после срезки, поэтому обновляйте срез и держите букет в прохладе.",
    },
    {
        "name": "Пионы",
        "instructions": "Поставьте пионы в прохладную воду, удалите лишние листья и меняйте воду ежедневно. Для более быстрого раскрытия используйте воду комнатной температуры.",
    },
    {
        "name": "Хризантемы",
        "instructions": "Хризантемы любят чистую прохладную воду и регулярное обновление среза. Удаляйте листья ниже уровня воды и увядшие соцветия.",
    },
    {
        "name": "Гортензии",
        "instructions": "Гортензии пьют много воды. Обновляйте срез, держите стебли в большом объеме воды и при потере тургора можно ненадолго погрузить соцветие в прохладную воду.",
    },
    {
        "name": "Лилии",
        "instructions": "Удаляйте пыльники после раскрытия бутонов, меняйте воду ежедневно и держите лилии вдали от прямого солнца. Листья ниже воды нужно убрать.",
    },
    {
        "name": "Эустома",
        "instructions": "Эустома любит чистую воду и прохладное место. Обновляйте срез раз в 1-2 дня и удаляйте увядшие бутоны.",
    },
]

DEFAULT_INFO_BLOCKS = [
    (
        "about",
        "О магазине",
        "**Market Mint** помогает бизнесу превращать внимание аудитории в заявки, продажи и устойчивый рост. 🚀\n\nМы собираем понятные маркетинговые решения, которые работают быстро, выглядят уверенно и не теряются в шуме.",
    ),
    ("contacts", "Контакты", "Для уточнения заказа напишите нам в Telegram: @N1ght_Eagle"),
    ("faq", "FAQ", json.dumps(DEFAULT_FAQ_ITEMS, ensure_ascii=False)),
]


async def create_tables_and_seed():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await _ensure_product_columns(conn)
        await _ensure_user_columns(conn)
        await _ensure_info_columns(conn)
    await seed_defaults()


async def _ensure_product_columns(conn: AsyncConnection):
    def product_columns(sync_conn):
        inspector = inspect(sync_conn)
        return {col["name"] for col in inspector.get_columns("products")}

    existing = await conn.run_sync(product_columns)
    dialect = conn.dialect.name
    additions = {
        "product_type": "VARCHAR(16) DEFAULT 'bouquet' NOT NULL",
        "care_profile_id": "INTEGER",
    }
    for column, ddl in additions.items():
        if column in existing:
            continue
        if dialect == "postgresql":
            await conn.execute(text(f"ALTER TABLE products ADD COLUMN IF NOT EXISTS {column} {ddl}"))
        else:
            await conn.execute(text(f"ALTER TABLE products ADD COLUMN {column} {ddl}"))


async def _ensure_user_columns(conn: AsyncConnection):
    def user_columns(sync_conn):
        inspector = inspect(sync_conn)
        return {col["name"] for col in inspector.get_columns("users")}

    existing = await conn.run_sync(user_columns)
    additions = {
        "last_name": "VARCHAR(128)",
        "photo_url": "VARCHAR(512)",
    }
    for column, ddl in additions.items():
        if column in existing:
            continue
        if conn.dialect.name == "postgresql":
            await conn.execute(text(f"ALTER TABLE users ADD COLUMN IF NOT EXISTS {column} {ddl}"))
        else:
            await conn.execute(text(f"ALTER TABLE users ADD COLUMN {column} {ddl}"))


async def _ensure_info_columns(conn: AsyncConnection):
    def info_columns(sync_conn):
        inspector = inspect(sync_conn)
        return {col["name"] for col in inspector.get_columns("shop_info_blocks")}

    existing = await conn.run_sync(info_columns)
    if "image_url" not in existing:
        if conn.dialect.name == "postgresql":
            await conn.execute(text("ALTER TABLE shop_info_blocks ADD COLUMN IF NOT EXISTS image_url VARCHAR(512)"))
        else:
            await conn.execute(text("ALTER TABLE shop_info_blocks ADD COLUMN image_url VARCHAR(512)"))

    await conn.execute(text("DELETE FROM shop_info_blocks WHERE key = 'delivery'"))


async def seed_defaults():
    async with async_session_maker() as db:
        await _seed_categories(db)
        await db.flush()
        await _seed_care_profiles(db)
        await _seed_info_blocks(db)
        await _normalize_catalog(db)
        await _seed_info_card(db)
        await db.commit()


async def _seed_categories(db: AsyncSession):
    for name, emoji, slug in DEFAULT_CATEGORIES:
        existing = await db.execute(select(Category).where(Category.slug == slug))
        category = existing.scalar_one_or_none()
        if not category:
            existing_by_name = await db.execute(select(Category).where(Category.name == name))
            category = existing_by_name.scalar_one_or_none()
        if not category:
            db.add(Category(name=name, emoji=emoji, slug=slug))
        else:
            category.name = name
            category.emoji = emoji
            category.slug = slug


async def _seed_care_profiles(db: AsyncSession):
    for item in DEFAULT_CARE_PROFILES:
        existing = await db.execute(select(CareProfile).where(CareProfile.name == item["name"]))
        if existing.scalar_one_or_none():
            continue
        db.add(CareProfile(
            name=item["name"],
            instructions=item["instructions"],
            cut_type=item.get("cut_type"),
            water_temperature=item.get("water_temperature"),
            water_amount=item.get("water_amount"),
            is_bouquet=item.get("is_bouquet", False),
        ))


async def _seed_info_blocks(db: AsyncSession):
    for key, title, content in DEFAULT_INFO_BLOCKS:
        existing = await db.execute(select(ShopInfoBlock).where(ShopInfoBlock.key == key))
        block = existing.scalar_one_or_none()
        if not block:
            db.add(ShopInfoBlock(key=key, title=title, content=content))
            continue
        if key == "about" and (
            "Dobro Flowers" in block.content
            or "Market Mind" in block.content
            or "Команда Market Mint занимается" in block.content
        ):
            block.title = title
            block.content = content


async def _normalize_catalog(db: AsyncSession):
    flowers_result = await db.execute(select(Category).where(Category.slug == "flowers"))
    flowers = flowers_result.scalar_one()
    category_result = await db.execute(select(Category))
    categories = category_result.scalars().all()
    fixed_ids = {category.id for category in categories if category.slug in FIXED_CATEGORY_SLUGS}
    legacy_ids = {category.id for category in categories if category.slug not in FIXED_CATEGORY_SLUGS}
    slug_by_id = {category.id: category.slug for category in categories}

    products_result = await db.execute(select(Product))
    for product in products_result.scalars().all():
        if product.category_id is None or product.category_id in legacy_ids or product.category_id not in fixed_ids:
            product.category_id = flowers.id
        if product.product_type == "bouquet":
            product.product_type = "flower_bouquet"
        elif product.product_type == "stem":
            product.product_type = "flower_stem"
        category_slug = slug_by_id.get(product.category_id, "flowers")
        allowed_types = SUBCATEGORY_BY_CATEGORY.get(category_slug, SUBCATEGORY_BY_CATEGORY["other"])
        if product.product_type not in allowed_types:
            product.product_type = DEFAULT_PRODUCT_TYPE_BY_CATEGORY.get(category_slug, "other")

    for category in categories:
        if category.slug not in FIXED_CATEGORY_SLUGS:
            await db.delete(category)


async def _seed_info_card(db: AsyncSession):
    other_result = await db.execute(select(Category).where(Category.slug == "other"))
    other = other_result.scalar_one()
    result = await db.execute(select(Product).where(Product.name == "Выходим за рамки"))
    product = result.scalar_one_or_none()
    if not product:
        product = Product(name="Выходим за рамки")
        db.add(product)
    product.description = BEYOND_LIMITS_DESCRIPTION
    product.product_type = "info_card"
    product.variants = []
    if not product.images or product.images == ["/assets/beyond-limits.png"]:
        product.images = ["/assets/beyond-limits.png"]
    product.category_id = other.id
    product.care_profile_id = None
    product.care_instructions = None
    product.stock = 0
    product.is_hidden = False
    product.is_new = False
    product.is_promo = False
    product.promo_text = None
