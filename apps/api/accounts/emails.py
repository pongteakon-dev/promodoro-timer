import logging
from concurrent.futures import ThreadPoolExecutor

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core import signing
from django.core.mail import send_mail
from django.template.loader import render_to_string

logger = logging.getLogger(__name__)
pool = ThreadPoolExecutor(max_workers=2)


def deliver(*args, **kwargs):
    try:
        send_mail(*args, **kwargs)
    except Exception:
        logger.exception("Email could not be sent")


def send_button_email(to, subject, message, button, url):
    context = {"message": message, "button": button, "url": url}
    text = render_to_string("emails/button.txt", context)
    html = render_to_string("emails/button.html", context)
    pool.submit(deliver, subject, text, None, [to], html_message=html)


def set_password_url(user):
    token = default_token_generator.make_token(user)
    return f"{settings.WEB_URL}/set-password#uid={user.pk}&token={token}"


def make_name(user, username):
    return signing.dumps({"uid": str(user.pk), "username": username}, salt="signup-name")


def read_name(user, name):
    try:
        data = signing.loads(name, salt="signup-name", max_age=settings.PASSWORD_RESET_TIMEOUT)
    except (signing.BadSignature, UnicodeError):
        return None
    return data["username"] if data["uid"] == str(user.pk) else None


def send_signup_email(user, username):
    if not user.is_active:
        return
    if user.is_pending:
        send_button_email(
            user.email,
            "Finish creating your account",
            "Choose a password to finish creating your account with the username "
            f'"{username}". This link expires in 1 hour. '
            "If you didn't sign up, you can ignore this email.",
            "Set your password",
            f"{set_password_url(user)}&name={make_name(user, username)}",
        )
    else:
        send_button_email(
            user.email,
            "You already have an account",
            "Someone tried to sign up with this email address, but you already have an account. "
            "If it wasn't you, you can ignore this email.",
            "Go to sign in",
            f"{settings.WEB_URL}/login",
        )


def send_forgot_password_email(user):
    send_button_email(
        user.email,
        "Set a new password",
        "Use this link to choose a new password. It expires in 1 hour. "
        "If you didn't request this, you can ignore this email.",
        "Set a new password",
        set_password_url(user),
    )
