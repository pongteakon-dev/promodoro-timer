from datetime import datetime
from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import ARRAY, ForeignKey, Text, false, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from api.db.base import Base

if TYPE_CHECKING:
    from api.models.linked_account import LinkedAccount


class OAuthToken(Base):
    __tablename__ = "oauth_tokens"

    linked_account_id: Mapped[UUID] = mapped_column(
        ForeignKey("linked_accounts.id", ondelete="CASCADE"), primary_key=True
    )
    access_token_enc: Mapped[bytes | None] = mapped_column()
    refresh_token_enc: Mapped[bytes | None] = mapped_column()
    access_expires_at: Mapped[datetime | None] = mapped_column()
    scopes: Mapped[list[str]] = mapped_column(ARRAY(Text))
    needs_reauth: Mapped[bool] = mapped_column(server_default=false())
    updated_at: Mapped[datetime] = mapped_column(
        server_default=func.now(), onupdate=func.now()
    )

    linked_account: Mapped["LinkedAccount"] = relationship(back_populates="oauth_token")
