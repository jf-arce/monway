from django.contrib import admin

from .models import PaymentMethod


@admin.register(PaymentMethod)
class PaymentMethodAdmin(admin.ModelAdmin):
    list_display = ['name', 'kind', 'owner', 'created_at']
    list_filter = ['kind']
    search_fields = ['name', 'owner__email']
