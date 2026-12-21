from django.contrib import admin

from .models import Expense, InstallmentPlan


class InstallmentPlanInline(admin.StackedInline):
    model = InstallmentPlan


@admin.register(Expense)
class ExpenseAdmin(admin.ModelAdmin):
    list_display = ['__str__', 'owner', 'household', 'amount_cents', 'currency', 'spent_on']
    list_filter = ['currency', 'category']
    search_fields = ['note', 'owner__email']
    inlines = [InstallmentPlanInline]
