from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.validators import RegexValidator
from django.db import IntegrityError, transaction
from rest_framework import serializers

from accounts.emails import read_name, send_forgot_password_email, send_signup_email
from accounts.google import read_code
from accounts.models import GENERATED_USERNAME, LinkedAccount, User, generate_username

ascii_only = RegexValidator(r"^[\x00-\x7f]+\Z", "Enter a valid email address.")


class EmailField(serializers.EmailField):
    def __init__(self, **kwargs):
        super().__init__(max_length=254, validators=[ascii_only], **kwargs)


class UsernameSerializer(serializers.Serializer):
    username = serializers.CharField()

    def validate_username(self, username):
        username = User.normalize_username(username)
        User._meta.get_field("username").run_validators(username)
        if GENERATED_USERNAME.fullmatch(username):
            raise serializers.ValidationError("Choose a different username.")
        holder = User.find_by_username(username)
        if holder and not holder.is_pending:
            raise serializers.ValidationError("A user with that username already exists.")
        return username


class SignupSerializer(UsernameSerializer):
    email = EmailField()

    def save(self):
        email = self.validated_data["email"]
        username = self.validated_data["username"]
        User.free_username(username)
        user = User.find_by_email(email)
        if user is None:
            try:
                with transaction.atomic():
                    user = User.objects.create_user(generate_username(), email)
            except IntegrityError:
                user = User.find_by_email(email)
        if user is None:
            raise serializers.ValidationError("Please try again.")
        send_signup_email(user, username)


class LoginSerializer(serializers.Serializer):
    email = EmailField()
    password = serializers.CharField(trim_whitespace=False)

    def validate(self, attrs):
        match = User.find_by_email(attrs["email"])
        username = match.username if match else ""

        user = authenticate(username=username, password=attrs["password"])
        if user is None:
            raise serializers.ValidationError("Wrong email or password.")
        return {"user": user}


class ForgotPasswordSerializer(serializers.Serializer):
    email = EmailField()

    def save(self):
        user = User.find_by_email(self.validated_data["email"])
        if user and user.is_active:
            send_forgot_password_email(user)


class NameField(serializers.Field):
    def to_internal_value(self, data):
        return str(data)


class SetPasswordSerializer(serializers.Serializer):
    uid = serializers.UUIDField()
    token = serializers.CharField()
    password = serializers.CharField(max_length=128, trim_whitespace=False)
    name = NameField(required=False, allow_null=True)

    def validate(self, attrs):
        users = User.objects.select_for_update()
        user = users.filter(pk=attrs["uid"], is_active=True).first()
        if not default_token_generator.check_token(user, attrs["token"]):
            raise serializers.ValidationError("This link is invalid or has expired.")
        username = read_name(user, attrs.get("name") or "")
        validate_password(attrs["password"], user)
        if username:
            validate_password(attrs["password"], User(username=username))
        return {"user": user, "password": attrs["password"], "username": username}

    def save(self):
        user = self.validated_data["user"]
        username = self.validated_data["username"]
        if user.is_pending:
            user.reset_username()
        user.set_password(self.validated_data["password"])
        user.save(update_fields=["password", "updated_at"])
        user.mark_email_verified()
        if username and user.needs_username:
            user.take_username(username)
        return user


class GoogleCodeSerializer(serializers.Serializer):
    code = serializers.CharField()
    verifier = serializers.RegexField(r"^[A-Za-z0-9._~-]{43,128}\Z")

    def validate(self, attrs):
        return {"profile": read_code(**attrs)}


class LinkedAccountSerializer(serializers.ModelSerializer):
    class Meta:
        model = LinkedAccount
        fields = ["id", "provider", "email", "can_sign_in"]


class MeSerializer(serializers.ModelSerializer):
    linked_accounts = LinkedAccountSerializer(many=True, read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "username",
            "needs_username",
            "email_verified_at",
            "linked_accounts",
        ]


class ListUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["email", "username"]
