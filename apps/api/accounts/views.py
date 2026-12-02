import re
import secrets
from urllib.parse import urlsplit

from authlib.common.errors import AuthlibBaseError
from django.conf import settings
from django.contrib.auth import login, logout, update_session_auth_hash
from django.db import transaction
from django.http import HttpResponse, HttpResponseBadRequest, HttpResponseRedirect
from django.urls import reverse
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from joserfc.errors import JoseError
from requests import RequestException
from rest_framework.exceptions import ValidationError
from rest_framework.generics import (
    GenericAPIView,
    ListAPIView,
    RetrieveAPIView,
    get_object_or_404,
)
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.google import get_google_profile, get_google_user, link_google, make_code, oauth
from accounts.models import User
from accounts.serializers import (
    ForgotPasswordSerializer,
    GoogleCodeSerializer,
    ListUserSerializer,
    LoginSerializer,
    MeSerializer,
    SetPasswordSerializer,
    SignupSerializer,
    UsernameSerializer,
)
from accounts.sessions import end_other_sessions, lock_session_user
from accounts.throttles import (
    LoginEmailThrottle,
    LoginIPThrottle,
    SendMailEmailThrottle,
    SendMailIPThrottle,
    SetPasswordIPThrottle,
)


@ensure_csrf_cookie
def csrf(request):
    return HttpResponse(status=204)


@method_decorator(csrf_protect, name="dispatch")
class SendMailView(GenericAPIView):
    permission_classes = [AllowAny]
    throttle_classes = [SendMailIPThrottle]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        throttle = SendMailEmailThrottle()
        if not throttle.allow_request(request, self):
            self.throttled(request, throttle.wait())

        serializer.save()
        return Response(status=204)


class Signup(SendMailView):
    serializer_class = SignupSerializer


class ForgotPassword(SendMailView):
    serializer_class = ForgotPasswordSerializer


@method_decorator(csrf_protect, name="dispatch")
class SetPassword(GenericAPIView):
    serializer_class = SetPasswordSerializer
    permission_classes = [AllowAny]
    throttle_classes = [SetPasswordIPThrottle]

    @transaction.atomic
    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        login(request, user)
        return Response(MeSerializer(user).data)


@method_decorator(csrf_protect, name="dispatch")
class Login(GenericAPIView):
    serializer_class = LoginSerializer
    permission_classes = [AllowAny]
    throttle_classes = [LoginIPThrottle, LoginEmailThrottle]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        login(request, user)
        return Response(MeSerializer(user).data)


@method_decorator(csrf_protect, name="dispatch")
class Logout(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        logout(request)
        return Response(status=204)


class Me(RetrieveAPIView):
    serializer_class = MeSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class ChooseUsername(GenericAPIView):
    serializer_class = UsernameSerializer
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        user = User.objects.select_for_update().get(pk=request.user.pk)
        if not user.needs_username:
            raise ValidationError(
                {"code": "username_chosen", "detail": "You've already chosen a username."}
            )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        if not user.take_username(serializer.validated_data["username"]):
            raise ValidationError({"username": ["A user with that username already exists."]})
        return Response(MeSerializer(user).data)


class ListUsers(ListAPIView):
    queryset = User.objects.order_by("date_joined")
    serializer_class = ListUserSerializer
    permission_classes = [IsAdminUser]


class UnlinkAccount(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def delete(self, request, pk):
        user = lock_session_user(request)
        account = get_object_or_404(user.linked_accounts, pk=pk)
        account.delete()
        if account.can_sign_in:
            end_other_sessions(request)
            update_session_auth_hash(request, user)
        return Response(status=204)


class ClientRedirect(HttpResponseRedirect):
    allowed_schemes = ["http", "https", urlsplit(settings.DESKTOP_URL).scheme]


def google_start(request):
    client = request.GET.get("client", "web")
    challenge = request.GET.get("challenge", "")
    if client not in settings.CLIENT_URLS or not re.fullmatch(r"[A-Za-z0-9_-]{43}", challenge):
        return HttpResponseBadRequest("Invalid client or challenge.")

    state = secrets.token_urlsafe(32)
    request.session[f"google_{state}"] = {"client": client, "challenge": challenge}
    callback_url = request.build_absolute_uri(reverse("google-callback"))
    return oauth.google.authorize_redirect(request, callback_url, state=state)


def google_callback(request):
    flow = request.session.pop(f"google_{request.GET.get('state')}", None)
    if flow is None:
        return ClientRedirect(f"{settings.WEB_URL}/auth/google#error=google_failed")

    url = f"{settings.CLIENT_URLS[flow['client']]}/auth/google"
    try:
        profile = get_google_profile(request)
    except (AuthlibBaseError, JoseError, RequestException, KeyError):
        return ClientRedirect(f"{url}#error=google_failed")
    return ClientRedirect(f"{url}#code={make_code(profile, flow['challenge'])}")


@method_decorator(csrf_protect, name="dispatch")
class GoogleSignIn(GenericAPIView):
    serializer_class = GoogleCodeSerializer
    permission_classes = [AllowAny]

    @transaction.atomic
    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = get_google_user(serializer.validated_data["profile"])
        login(request, user)
        return Response(MeSerializer(user).data)


class GoogleLink(GenericAPIView):
    serializer_class = GoogleCodeSerializer
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        user = lock_session_user(request)
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        account = link_google(user, serializer.validated_data["profile"])
        if account.can_sign_in:
            update_session_auth_hash(request, user)
        return Response({"email": account.email, "can_sign_in": account.can_sign_in})
