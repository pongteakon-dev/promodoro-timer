from hashlib import sha256

from rest_framework.throttling import SimpleRateThrottle


class IPThrottle(SimpleRateThrottle):
    def get_cache_key(self, request, view):
        ident = self.get_ident(request)
        return self.cache_format % {"scope": self.scope, "ident": ident}


class EmailThrottle(SimpleRateThrottle):
    def get_cache_key(self, request, view):
        email = request.data.get("email") if isinstance(request.data, dict) else None
        if not isinstance(email, str):
            return None
        ident = sha256(email.strip().lower().encode(errors="replace")).hexdigest()
        return self.cache_format % {"scope": self.scope, "ident": ident}


class LoginIPThrottle(IPThrottle):
    scope = "login_ip"


class LoginEmailThrottle(EmailThrottle):
    scope = "login_email"


class SendMailIPThrottle(IPThrottle):
    scope = "send_mail_ip"


class SendMailEmailThrottle(EmailThrottle):
    scope = "send_mail_email"


class SetPasswordIPThrottle(IPThrottle):
    scope = "set_password_ip"
