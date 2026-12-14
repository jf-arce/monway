from django.contrib import admin

from .models import RecurringExpense


@admin.register(RecurringExpense)
class RecurringExpenseAdmin(admin.ModelAdmin):
    list_display = ['name', 'category', 'frequency', 'owner', 'created_at']
    list_filter = ['category', 'frequency']
    search_fields = ['name', 'owner__email']
