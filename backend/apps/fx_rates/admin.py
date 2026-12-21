from django.contrib import admin

from .models import FxRate


@admin.register(FxRate)
class FxRateAdmin(admin.ModelAdmin):
    list_display = ['source', 'date', 'buy', 'sell', 'fetched_at']
    list_filter = ['source']
    date_hierarchy = 'date'
