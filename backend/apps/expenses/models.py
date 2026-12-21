import uuid

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models

from apps.recurring_expenses.models import Currency

NOTE_MAX_LENGTH = 120
MIN_INSTALLMENTS = 2
MAX_INSTALLMENTS = 60


class FxSource(models.TextChoices):
    OFICIAL = 'oficial', 'Oficial'
    TARJETA = 'tarjeta', 'Tarjeta'
    MANUAL = 'manual', 'Manual'


class Expense(models.Model):
    # Primero van los campos no nulos, luego los nulos, y finalmente los campos de auditoría.

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name='titular',
        on_delete=models.CASCADE,
        related_name='expenses',
    )
    category = models.ForeignKey(
        'categories.Category',
        verbose_name='categoría',
        on_delete=models.PROTECT,
    )
    amount_cents = models.BigIntegerField(
        'importe en centavos',
    )
    currency = models.CharField(
        'moneda',
        max_length=3,
        choices=Currency,
        default=Currency.ARS,
    )
    amount_ars_cents = models.BigIntegerField(
        'importe en centavos de peso',
    )
    spent_on = models.DateField(
        'fecha del gasto',
    )
    # Lo genera el cliente: repetir el mismo pedido no carga el gasto dos veces.
    client_id = models.UUIDField(
        'identificador del cliente',
        default=uuid.uuid4,
    )
    household = models.ForeignKey(
        'households.Household',
        verbose_name='hogar',
        on_delete=models.CASCADE,
        related_name='expenses',
        null=True,
        blank=True,
    )
    payment_method = models.ForeignKey(
        'payment_methods.PaymentMethod',
        verbose_name='medio de pago',
        on_delete=models.RESTRICT,
        related_name='expenses',
        null=True,
        blank=True,
    )
    paid_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name='pagado por',
        on_delete=models.SET_NULL,
        related_name='expenses_paid',
        null=True,
        blank=True,
    )
    fx_rate = models.DecimalField(
        'cotización',
        max_digits=12,
        decimal_places=4,
        null=True,
        blank=True,
    )
    # Vacío si el gasto es en pesos.
    fx_source = models.CharField(
        'fuente de la cotización',
        max_length=8,
        choices=FxSource,
        blank=True,
    )
    note = models.CharField(
        'nota',
        max_length=NOTE_MAX_LENGTH,
        blank=True,
    )
    # El pago de un gasto que se repite: cuál y qué vencimiento. Si ese gasto se borra, el pago queda.
    recurring_expense = models.ForeignKey(
        'recurring_expenses.RecurringExpense',
        verbose_name='gasto recurrente',
        on_delete=models.SET_NULL,
        related_name='payments',
        null=True,
        blank=True,
    )
    due_on = models.DateField(
        'vencimiento que paga',
        null=True,
        blank=True,
    )
    # Algo aislado, fuera de lo habitual: permite separarlo en los reportes.
    is_one_off = models.BooleanField(
        'puntual',
        default=False,
    )
    created_at = models.DateTimeField(
        'creado',
        auto_now_add=True,
    )

    class Meta:
        verbose_name = 'gasto del día a día'
        verbose_name_plural = 'gastos del día a día'
        ordering = ['-spent_on', '-created_at']
        indexes = [
            models.Index(fields=['owner', 'spent_on'], name='expense_owner_spent_on'),
            models.Index(fields=['household', 'spent_on'], name='expense_household_spent_on'),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['owner', 'client_id'],
                name='expense_client_id_unique_per_owner',
            ),
            models.UniqueConstraint(
                fields=['recurring_expense', 'due_on'],
                name='expense_due_paid_once',
            ),
            models.CheckConstraint(
                condition=models.Q(recurring_expense__isnull=True) | models.Q(due_on__isnull=False),
                name='expense_recurring_payment_has_due_date',
            ),
            models.CheckConstraint(
                condition=models.Q(amount_cents__gt=0),
                name='expense_amount_is_positive',
            ),
            # En Personal siempre paga el titular.
            models.CheckConstraint(
                condition=models.Q(household__isnull=False) | models.Q(paid_by__isnull=True),
                name='expense_paid_by_only_in_household',
            ),
            models.CheckConstraint(
                condition=models.Q(
                    currency='ARS',
                    fx_rate__isnull=True,
                    fx_source='',
                    amount_ars_cents=models.F('amount_cents'),
                )
                | models.Q(
                    currency='USD',
                    fx_rate__isnull=False,
                    fx_rate__gt=0,
                    fx_source__in=FxSource.values,
                    amount_ars_cents__gt=0,
                ),
                name='expense_fx_matches_currency',
            ),
        ]

    def clean(self) -> None:
        # La API ya lo comprueba; esto cubre el admin, que guarda sin pasar por ella.
        method = self.payment_method
        if method is not None and method.owner_id != self.owner_id:
            raise ValidationError({'payment_method': 'El medio de pago tiene que ser del mismo titular.'})

    def __str__(self) -> str:
        return self.note or self.category.name


# Solo guarda cuántas cuotas son y desde cuándo: cuál toca cada mes y su importe se calculan.
class InstallmentPlan(models.Model):
    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )
    expense = models.OneToOneField(
        Expense,
        verbose_name='gasto',
        on_delete=models.CASCADE,
        related_name='installment_plan',
    )
    count = models.PositiveSmallIntegerField(
        'cantidad de cuotas',
    )
    # Siempre el día 1.
    first_month = models.DateField(
        'mes de la primera cuota',
    )

    class Meta:
        verbose_name = 'plan de cuotas'
        verbose_name_plural = 'planes de cuotas'
        constraints = [
            models.CheckConstraint(
                condition=models.Q(count__gte=MIN_INSTALLMENTS, count__lte=MAX_INSTALLMENTS),
                name='installment_plan_count_in_range',
            ),
            models.CheckConstraint(
                condition=models.Q(first_month__day=1),
                name='installment_plan_first_month_is_day_one',
            ),
        ]

    def __str__(self) -> str:
        return f'{self.count} cuotas'
