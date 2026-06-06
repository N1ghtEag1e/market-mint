from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class CareProfile(Base):
    __tablename__ = "care_profiles"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(96), unique=True, index=True)
    instructions: Mapped[str] = mapped_column(Text)
    cut_type: Mapped[str | None] = mapped_column(String(128))
    water_temperature: Mapped[str | None] = mapped_column(String(128))
    water_amount: Mapped[str | None] = mapped_column(String(128))
    is_bouquet: Mapped[bool] = mapped_column(default=False)
    is_custom: Mapped[bool] = mapped_column(default=False)

    products: Mapped[list["Product"]] = relationship(back_populates="care_profile")
