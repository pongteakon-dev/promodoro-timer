import secrets

from authlib.integrations.django_client import OAuth
from authlib.oauth2.rfc7636 import create_s256_code_challenge
from django.conf import settings
from django.core import signing
from django.db import IntegrityError, transaction
from rest_framework.exceptions import APIException

from accounts.models import LinkedAccount, User, generate_username

oauth = OAuth()
oauth.register(
    "google",
    client_id=settings.GOOGLE_CLIENT_ID,
    client_secret=settings.GOOGLE_CLIENT_SECRET,
    server_metadata_url="https://accounts.google.com/.well-known/openid-configuration",
    client_kwargs={"scope": "openid email profile", "code_challenge_method": "S256"},
)

ERRORS = {
    "account_disabled": "This account has been disabled.",
    "email_in_use": "This Google account's email address belongs to another user.",
    "email_not_verified": "Google has not verified this email address.",
    "email_taken": (
        "This email address is already associated with an existing account. "
        "Please sign in using a different method."
    ),
    "google_already_linked": (
        "You already have a Google account connected. Disconnect it before connecting another."
    ),
    "google_failed": "We couldn't complete the request with Google. Please try again.",
    "google_sign_in_off": (
        "Google sign-in is not enabled for this account. "
        "Please sign in using a different method."
    ),
    "google_taken": "This Google account is already linked to another user.",
    "verify_email_first": (
        "Please verify your email address before linking this Google account. "
        "You can do this by using Forgot password."
    ),
}


class GoogleError(APIException):
    status_code = 400

    def __init__(self, code):
        super().__init__({"code": code, "detail": ERRORS[code]})


def get_google_profile(request):
    claims_options = {
        "iss": {"values": ["https://accounts.google.com"]},
        "aud": {"essential": True, "value": settings.GOOGLE_CLIENT_ID},
    }
    token = oauth.google.authorize_access_token(request, claims_options=claims_options)
    claims = token["userinfo"]
    return {
        "sub": claims["sub"],
        "email": claims["email"],
        "email_verified": claims.get("email_verified") is True,
        "name": claims.get("name", ""),
    }


def make_code(profile, challenge):
    return signing.dumps({"profile": profile, "challenge": challenge}, salt="google")


def read_code(code, verifier):
    try:
        data = signing.loads(code, salt="google", max_age=120)
    except signing.BadSignature:
        raise GoogleError("google_failed")
    if create_s256_code_challenge(verifier) != data["challenge"]:
        raise GoogleError("google_failed")
    return data["profile"]


def get_google_account(profile):
    return LinkedAccount.objects.filter(
        provider="google", provider_account_id=profile["sub"]
    ).first()


def email_in_use(email, ignore_user=None):
    users = User.objects.filter(email__iexact=email)
    accounts = LinkedAccount.objects.filter(email__iexact=email)
    if ignore_user:
        users = users.exclude(pk=ignore_user.pk)
        accounts = accounts.exclude(user=ignore_user)
    return users.exists() or accounts.exists()


def get_google_user(profile):
    account = get_google_account(profile)

    if account is None:
        try:
            return create_google_user(profile)
        except IntegrityError:
            raise GoogleError("google_failed")
    if not account.can_sign_in:
        raise GoogleError("google_sign_in_off")
    if not account.user.is_active:
        raise GoogleError("account_disabled")
    return account.user


def get_pending_user(email):
    match = User.find_by_email(email)
    if match is None:
        return None
    user = User.objects.select_for_update().get(pk=match.pk)
    return user if user.is_pending else None


@transaction.atomic
def create_google_user(profile):
    email = profile["email"]

    if not profile["email_verified"]:
        raise GoogleError("email_not_verified")

    user = get_pending_user(email)
    if email_in_use(email, ignore_user=user):
        raise GoogleError("email_taken")

    if user is None:
        user = User(
            username=generate_username(),
            email=User.objects.normalize_email(email),
        )
    user.set_password(secrets.token_urlsafe(32))
    user.save()
    user.mark_email_verified()
    user.linked_accounts.create(
        provider="google",
        provider_account_id=profile["sub"],
        email=email,
        display_name=profile["name"],
        can_sign_in=True,
    )
    return user


@transaction.atomic
def link_google(user, profile):
    User.objects.select_for_update().get(pk=user.pk)
    account = get_google_account(profile)
    same_email = profile["email"].lower() == user.email.lower()

    if account and account.user_id != user.id:
        raise GoogleError("google_taken")
    if account is None and user.linked_accounts.filter(provider="google").exists():
        raise GoogleError("google_already_linked")
    if not profile["email_verified"]:
        raise GoogleError("email_not_verified")
    if email_in_use(profile["email"], ignore_user=user):
        raise GoogleError("email_in_use")
    if not same_email and not user.email_verified_at:
        raise GoogleError("verify_email_first")

    account = account or LinkedAccount(
        user=user, provider="google", provider_account_id=profile["sub"]
    )
    account.email = profile["email"]
    account.display_name = profile["name"]
    account.can_sign_in = account.can_sign_in or same_email

    try:
        with transaction.atomic():
            account.save()
            if same_email:
                user.mark_email_verified()
    except IntegrityError:
        raise GoogleError("google_failed")
    return account
