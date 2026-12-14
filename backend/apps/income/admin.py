from django.contrib import admin

from .models import IncomeSource, TaxProfile


@admin.register(IncomeSource)
class IncomeSourceAdmin(admin.ModelAdmin):
    list_display = ['name', 'kind', 'frequency', 'owner', 'created_at']
    list_filter = ['kind', 'frequency']
    search_fields = ['name', 'owner__email']


@admin.register(TaxProfile)
class TaxProfileAdmin(admin.ModelAdmin):
    list_display = ['owner', 'status', 'category', 'no_income', 'created_at']
    list_filter = ['status', 'no_income']
    search_fields = ['owner__email']
