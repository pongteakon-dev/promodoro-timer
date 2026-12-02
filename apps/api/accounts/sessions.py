from django.contrib.auth import HASH_SESSION_KEY, SESSION_KEY
from django.contrib.sessions.models import Session
from django.utils import timezone
from django.utils.crypto import constant_time_compare
from rest_framework.exceptions import NotAuthenticated

from accounts.models import User


def lock_session_user(request):
    user = User.lock(request.user.pk)
    if user is None or not request.session.exists(request.session.session_key):
        raise NotAuthenticated
    session_hash = request.session.get(HASH_SESSION_KEY, "")
    if not constant_time_compare(session_hash, user.get_session_auth_hash()):
        raise NotAuthenticated
    return user


def end_other_sessions(request):
    user_id = request.session[SESSION_KEY]
    sessions = Session.objects.filter(expire_date__gt=timezone.now())
    for session in sessions.exclude(pk=request.session.session_key).iterator():
        if session.get_decoded().get(SESSION_KEY) == user_id:
            session.delete()
