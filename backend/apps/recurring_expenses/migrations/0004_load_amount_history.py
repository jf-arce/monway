from django.db import migrations
from django.utils import timezone


def load_history(apps, schema_editor):
    RecurringExpense = apps.get_model('recurring_expenses', 'RecurringExpense')
    RecurringExpenseAmount = apps.get_model('recurring_expenses', 'RecurringExpenseAmount')
    RecurringExpenseAmount.objects.bulk_create(
        RecurringExpenseAmount(
            expense=expense,
            amount_cents=expense.amount_cents,
            currency=expense.currency,
            recorded_on=timezone.localdate(expense.created_at),
        )
        for expense in RecurringExpense.objects.filter(amount_cents__isnull=False)
    )


class Migration(migrations.Migration):

    dependencies = [
        ('recurring_expenses', '0003_amount_history'),
    ]

    operations = [
        migrations.RunPython(load_history, migrations.RunPython.noop),
    ]
