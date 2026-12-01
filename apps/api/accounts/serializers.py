from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.db.models import Value
from django.db.models.functions import Lower
from django.db.models.lookups import Exact
from rest_framework import serializers

from accounts.google import read_code
from accounts.models import User


class SignupSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["email", "username", "password"]
        extra_kwargs = {"password": {"write_only": True, "trim_whitespace": False}}

    def validate(self, attrs):
        user = User(**attrs)
        user.full_clean()
        validate_password(user.password, user)
        return attrs

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(trim_whitespace=False)

    def validate(self, attrs):
        same_email = Exact(Lower("email"), Lower(Value(attrs["email"])))
        match = User.objects.filter(same_email).first()
        username = match.username if match else ""

        user = authenticate(username=username, password=attrs["password"])
        if user is None:
            raise serializers.ValidationError("Wrong email or password.")
        return {"user": user}


class GoogleCodeSerializer(serializers.Serializer):
    code = serializers.CharField()
    verifier = serializers.RegexField(r"^[A-Za-z0-9._~-]{43,128}\Z")

    def validate(self, attrs):
        return {"profile": read_code(**attrs)}


class MeSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "username"]


class ListUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["email", "username"]
