from sqlalchemy import inspect, select, text
from sqlalchemy.ext.asyncio import AsyncConnection, AsyncSession

from app.database import Base, async_session_maker, engine
from app.models import CareProfile, Category, ShopInfoBlock


DEFAULT_CATEGORIES = [
    ("Для мамы", "💐", "for-mom"),
    ("На свидание", "🌹", "date"),
    ("День рождения", "🎂", "birthday"),
    ("Извиниться", "🤍", "sorry"),
    ("Без повода", "✨", "just-because"),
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
    ("about", "О магазине", "Dobro Flowers собирает свежие букеты и композиции с доставкой по городу."),
    ("delivery", "Доставка", "Укажите дату, удобный временной слот, адрес и контактный телефон при оформлении заказа."),
    ("contacts", "Контакты", "Для уточнения заказа напишите менеджеру в Telegram."),
]


async def create_tables_and_seed():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
        await _ensure_product_columns(conn)
        await _ensure_user_columns(conn)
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


async def seed_defaults():
    async with async_session_maker() as db:
        await _seed_categories(db)
        await _seed_care_profiles(db)
        await _seed_info_blocks(db)
        await db.commit()


async def _seed_categories(db: AsyncSession):
    for name, emoji, slug in DEFAULT_CATEGORIES:
        existing = await db.execute(select(Category).where(Category.slug == slug))
        if not existing.scalar_one_or_none():
            db.add(Category(name=name, emoji=emoji, slug=slug))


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
        if not existing.scalar_one_or_none():
            db.add(ShopInfoBlock(key=key, title=title, content=content))
