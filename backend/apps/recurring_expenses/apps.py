from django.apps import AppConfig


class RecurringExpensesConfig(AppConfig):
    name = 'apps.recurring_expenses'

    def ready(self) -> None:
        from . import signals  # noqa: F401
