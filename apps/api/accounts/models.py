import re
import secrets
import uuid

from django.contrib.auth.models import AbstractUser
from django.contrib.auth.validators import UnicodeUsernameValidator
from django.contrib.postgres.fields import ArrayField
from django.core.validators import MinLengthValidator
from django.db import DatabaseError, models, transaction
from django.db.models import Value
from django.db.models.functions import Length, Lower
from django.db.models.lookups import Exact
from django.utils import timezone
from django.utils.crypto import salted_hmac

GENERATED_USERNAME = re.compile(r"user_[0-9a-f]{12}", re.IGNORECASE)


def generate_username():
    return f"user_{secrets.token_hex(6)}"


class User(AbstractUser):
    id = models.UUIDField(primary_key=True, default=uuid.uuid7, editable=False)
    username = models.CharField(
        max_length=30,
        unique=True,
        validators=[MinLengthValidator(3), UnicodeUsernameValidator()],
    )
    email = models.EmailField()
    email_verified_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta(AbstractUser.Meta):
        constraints = [
            models.CheckConstraint(
                condition=models.lookups.GreaterThanOrEqual(Length("username"), 3),
                name="user_username_min_length",
            ),
            models.UniqueConstraint(
                Lower("username"),
                name="user_username_lower_uniq",
                violation_error_message="A user with that username already exists.",
            ),
            models.UniqueConstraint(
                Lower("email"),
                name="user_email_lower_uniq",
                violation_error_message="A user with that email already exists.",
            ),
        ]

    @classmethod
    def find_by_email(cls, email):
        return cls.objects.filter(Exact(Lower("email"), Lower(Value(email)))).first()

    @classmethod
    def find_by_username(cls, username):
        return cls.objects.filter(Exact(Lower("username"), Lower(Value(username)))).first()

    @classmethod
    def lock(cls, pk):
        return cls.objects.select_for_update().filter(pk=pk).first()

    @classmethod
    def lock_if_pending(cls, match):
        user = cls.lock(match.pk) if match else None
        return user if user and user.is_pending else None

    @classmethod
    @transaction.atomic
    def free_username(cls, username):
        holder = cls.lock_if_pending(cls.find_by_username(username))
        if holder:
            holder.reset_username()

    @property
    def is_pending(self):
        return (
            self.is_active
            and not self.is_staff
            and not self.is_superuser
            and not self.has_usable_password()
            and self.last_login is None
            and self.email_verified_at is None
            and not self.linked_accounts.exists()
        )

    @property
    def needs_username(self):
        return GENERATED_USERNAME.fullmatch(self.username) is not None

    def reset_username(self):
        if not self.needs_username:
            self.username = generate_username()
            self.save(update_fields=["username", "updated_at"])

    def take_username(self, username):
        previous = self.username
        try:
            with transaction.atomic():
                User.free_username(username)
                self.username = username
                self.save(update_fields=["username", "updated_at"])
        except DatabaseError:
            self.username = previous
            return False
        return True

    def mark_email_verified(self):
        if self.email_verified_at is None:
            self.email_verified_at = timezone.now()
            self.save(update_fields=["email_verified_at", "updated_at"])

    def _get_session_auth_hash(self, secret=None):
        auth_hash = super()._get_session_auth_hash(secret)
        links = self.linked_accounts.filter(can_sign_in=True).order_by("pk")
        link_ids = ",".join(str(pk) for pk in links.values_list("pk", flat=True))
        if not link_ids:
            return auth_hash
        return salted_hmac(
            "accounts.User.session", auth_hash + link_ids, secret=secret, algorithm="sha256"
        ).hexdigest()


class LinkedAccount(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid7, editable=False)
    user = models.ForeignKey(
        User, on_delete=models.DB_CASCADE, related_name="linked_accounts"
    )
    can_sign_in = models.BooleanField(default=False, db_default=False)
    provider = models.CharField(max_length=50)
    provider_account_id = models.CharField(max_length=255)
    email = models.EmailField(blank=True)
    display_name = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["provider", "provider_account_id"],
                name="linked_account_provider_uniq",
            ),
            models.UniqueConstraint(
                fields=["user", "provider"],
                name="linked_account_user_provider_uniq",
            ),
        ]

    def __str__(self):
        return f"{self.provider}: {self.display_name or self.provider_account_id}"


class OAuthToken(models.Model):
    linked_account = models.OneToOneField(
        LinkedAccount,
        on_delete=models.DB_CASCADE,
        primary_key=True,
        related_name="oauth_token",
    )
    access_token_enc = models.BinaryField(null=True, blank=True)
    refresh_token_enc = models.BinaryField(null=True, blank=True)
    access_expires_at = models.DateTimeField(null=True, blank=True)
    scopes = ArrayField(models.CharField(max_length=255))
    needs_reauth = models.BooleanField(default=False, db_default=False)
    updated_at = models.DateTimeField(auto_now=True)
