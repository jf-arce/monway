from django.contrib import admin
from django.http import HttpRequest

from .models import Household, HouseholdInvite, HouseholdMember


class HouseholdMemberInline(admin.TabularInline):
    model = HouseholdMember
    extra = 0
    autocomplete_fields = ['user']


@admin.register(Household)
class HouseholdAdmin(admin.ModelAdmin):
    list_display = ['name', 'color', 'created_at']
    search_fields = ['name']
    inlines = [HouseholdMemberInline]


@admin.register(HouseholdInvite)
class HouseholdInviteAdmin(admin.ModelAdmin):
    list_display = ['household', 'role', 'created_by', 'created_at', 'expires_at', 'used_at']
    # Un enlace usado o vencido no se reactiva desde el panel.
    readonly_fields = ['token_hash', 'created_by', 'used_by', 'created_at', 'expires_at', 'used_at']

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False
