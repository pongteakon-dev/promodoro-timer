from datetime import datetime
from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import ForeignKey, UniqueConstraint, false, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from api.db.base import Base

if TYPE_CHECKING:
    from api.models.oauth_token import OAuthToken
    from api.models.user import User


class LinkedAccount(Base):
    __tablename__ = "linked_accounts"

    id: Mapped[UUID] = mapped_column(primary_key=True, server_default=text("uuidv7()"))
    user_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    can_sign_in: Mapped[bool] = mapped_column(server_default=false())
    provider: Mapped[str] = mapped_column()
    provider_account_id: Mapped[str] = mapped_column()
    email: Mapped[str | None] = mapped_column()
    display_name: Mapped[str | None] = mapped_column()
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())

    user: Mapped["User"] = relationship(back_populates="linked_accounts")
    oauth_token: Mapped["OAuthToken | None"] = relationship(
        back_populates="linked_account",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    __table_args__ = (UniqueConstraint("provider", "provider_account_id"),)
