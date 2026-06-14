from pydantic import BaseModel


class CareProfileOut(BaseModel):
    id: int
    name: str
    instructions: str
    cut_type: str | None
    water_temperature: str | None
    water_amount: str | None
    is_bouquet: bool

    model_config = {"from_attributes": True}


class InfoBlockOut(BaseModel):
    id: int
    key: str
    title: str
    content: str
    image_url: str | None = None

    model_config = {"from_attributes": True}


class InfoBlockUpdate(BaseModel):
    title: str
    content: str
    image_url: str | None = None
