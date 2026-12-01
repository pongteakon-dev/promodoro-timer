from django.urls import path

from accounts import views

urlpatterns = [
    path("csrf/", views.csrf, name="csrf"),
    path("signup/", views.Signup.as_view(), name="signup"),
    path("login/", views.Login.as_view(), name="login"),
    path("logout/", views.Logout.as_view(), name="logout"),
    path("password/forgot/", views.ForgotPassword.as_view(), name="password-forgot"),
    path("password/set/", views.SetPassword.as_view(), name="password-set"),
    path("me/", views.Me.as_view(), name="me"),
    path("username/", views.ChooseUsername.as_view(), name="choose-username"),
    path("google/start/", views.google_start, name="google-start"),
    path("google/callback/", views.google_callback, name="google-callback"),
    path("google/sign-in/", views.GoogleSignIn.as_view(), name="google-sign-in"),
    path("google/link/", views.GoogleLink.as_view(), name="google-link"),
    path("linked-accounts/<uuid:pk>/", views.UnlinkAccount.as_view(), name="unlink-account"),
    path("users/", views.ListUsers.as_view(), name="list-users"),
]
