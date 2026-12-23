from django.contrib import admin

from .models import RecurringExpense, RecurringExpenseAmount


class RecurringExpenseAmountInline(admin.TabularInline):
    model = RecurringExpenseAmount
    extra = 0


@admin.register(RecurringExpense)
class RecurringExpenseAdmin(admin.ModelAdmin):
    list_display = ['name', 'category', 'frequency', 'owner', 'created_at']
    list_filter = ['category', 'frequency']
    search_fields = ['name', 'owner__email']
    inlines = [RecurringExpenseAmountInline]
    # Las imágenes entran solo por la API, que las valida y las vuelve a codificar.
    exclude = ['image']
