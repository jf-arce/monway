from django.contrib import admin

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
    readonly_fields = ['token_hash']
