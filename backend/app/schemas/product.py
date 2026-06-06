from pydantic import BaseModel


class VariantSchema(BaseModel):
    qty: int
    price: int


class CategoryOut(BaseModel):
    id: int
    name: str
    emoji: str
    slug: str

    model_config = {"from_attributes": True}


class CareProfileOut(BaseModel):
    id: int
    name: str
    instructions: str
    cut_type: str | None
    water_temperature: str | None
    water_amount: str | None
    is_bouquet: bool

    model_config = {"from_attributes": True}


class ProductOut(BaseModel):
    id: int
    name: str
    description: str | None
    care_instructions: str | None
    product_type: str
    variants: list[VariantSchema]
    images: list[str]
    category: CategoryOut | None
    category_id: int | None
    care_profile_id: int | None
    care_profile: CareProfileOut | None
    stock: int
    is_hidden: bool
    is_new: bool
    is_promo: bool
    promo_text: str | None
    purchase_count: int

    model_config = {"from_attributes": True}


class ProductCreate(BaseModel):
    name: str
    description: str | None = None
    care_instructions: str | None = None
    product_type: str = "bouquet"
    variants: list[VariantSchema] = []
    images: list[str] = []
    category_id: int | None = None
    care_profile_id: int | None = None
    stock: int = 0
    is_new: bool = False
    is_promo: bool = False
    promo_text: str | None = None


class ProductUpdate(ProductCreate):
    is_hidden: bool = False
