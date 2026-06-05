from pydantic import BaseModel


class CategoryCreate(BaseModel):
    name: str
    emoji: str = "🌸"
    slug: str


class CategoryOut(BaseModel):
    id: int
    name: str
    emoji: str
    slug: str

    model_config = {"from_attributes": True}
