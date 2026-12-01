from django.urls import path

from accounts import views

urlpatterns = [
    path("csrf/", views.csrf, name="csrf"),
    path("signup/", views.Signup.as_view(), name="signup"),
    path("login/", views.Login.as_view(), name="login"),
    path("logout/", views.Logout.as_view(), name="logout"),
    path("me/", views.Me.as_view(), name="me"),
    path("google/start/", views.google_start, name="google-start"),
    path("google/callback/", views.google_callback, name="google-callback"),
    path("google/sign-in/", views.GoogleSignIn.as_view(), name="google-sign-in"),
    path("google/link/", views.GoogleLink.as_view(), name="google-link"),
    path("users/", views.ListUsers.as_view(), name="list-users"),
]
