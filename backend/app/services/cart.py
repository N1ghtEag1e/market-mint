import json
import redis.asyncio as aioredis
from app.config import settings

_redis: aioredis.Redis | None = None


def get_redis() -> aioredis.Redis:
    global _redis
    if _redis is None:
        _redis = aioredis.from_url(settings.redis_url, decode_responses=True)
    return _redis


CART_TTL = 60 * 60 * 24 * 7  # 7 days


async def get_cart(user_id: int) -> dict:
    r = get_redis()
    data = await r.get(f"cart:{user_id}")
    return json.loads(data) if data else {}


async def set_cart(user_id: int, cart: dict):
    r = get_redis()
    await r.setex(f"cart:{user_id}", CART_TTL, json.dumps(cart))


async def clear_cart(user_id: int):
    r = get_redis()
    await r.delete(f"cart:{user_id}")
