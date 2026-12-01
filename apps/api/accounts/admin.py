from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import LinkedAccount, User


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets = (
        *UserAdmin.fieldsets,
        ("Email verification", {"fields": ("email_verified_at",)}),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": ("username", "email", "usable_password", "password1", "password2"),
            },
        ),
    )


@admin.register(LinkedAccount)
class LinkedAccountAdmin(admin.ModelAdmin):
    list_display = ("user", "provider", "email", "can_sign_in", "created_at")
    list_filter = ("provider", "can_sign_in")
    search_fields = ("user__username", "user__email", "email")
    autocomplete_fields = ("user",)
