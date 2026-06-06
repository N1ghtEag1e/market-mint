from pydantic import BaseModel


class UserOut(BaseModel):
    id: int
    telegram_id: int
    username: str | None
    first_name: str | None
    last_name: str | None
    photo_url: str | None
    phone: str | None

    model_config = {"from_attributes": True}


class ImportantDateCreate(BaseModel):
    label: str
    month: int
    day: int


class ImportantDateOut(BaseModel):
    id: int
    label: str
    month: int
    day: int

    model_config = {"from_attributes": True}
