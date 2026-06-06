import hashlib
import hmac
import json
from urllib.parse import parse_qsl

from fastapi import Header, HTTPException

from app.config import settings


def _parse_init_data(init_data: str) -> dict:
    pairs = dict(parse_qsl(init_data, keep_blank_values=True))
    received_hash = pairs.pop("hash", None)
    if not received_hash:
        raise HTTPException(401, "Missing Telegram initData hash")

    data_check_string = "\n".join(f"{k}={v}" for k, v in sorted(pairs.items()))
    secret_key = hmac.new(b"WebAppData", settings.bot_token.encode(), hashlib.sha256).digest()
    calculated_hash = hmac.new(secret_key, data_check_string.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(calculated_hash, received_hash):
        raise HTTPException(401, "Invalid Telegram initData")
    return pairs


def _user_from_authorization(authorization: str | None) -> dict:
    if not authorization or not authorization.startswith("tma "):
        raise HTTPException(401, "Telegram initData is required")
    data = _parse_init_data(authorization[4:])
    user_raw = data.get("user")
    if not user_raw:
        raise HTTPException(401, "Telegram user is required")
    try:
        return json.loads(user_raw)
    except json.JSONDecodeError:
        raise HTTPException(401, "Invalid Telegram user")


async def require_telegram_user(authorization: str | None = Header(default=None)) -> dict:
    user = _user_from_authorization(authorization)
    try:
        user["id"] = int(user["id"])
    except (KeyError, TypeError, ValueError, json.JSONDecodeError):
        raise HTTPException(401, "Invalid Telegram user")
    return user


async def require_admin(authorization: str | None = Header(default=None)) -> int:
    user = await require_telegram_user(authorization)
    user_id = user["id"]
    if user_id not in settings.admin_ids_list:
        raise HTTPException(403, "Admin access required")
    return user_id
