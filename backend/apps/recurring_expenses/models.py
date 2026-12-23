import uuid
from datetime import date

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

from .images import image_path
from .recurrence import Frequency

NAME_MAX_LENGTH = 60


def current_day() -> date:
    return timezone.localdate()


class AmountKind(models.TextChoices):
    FIXED = 'fixed', 'Fijo'
    VARIABLE = 'variable', 'Variable'


class Currency(models.TextChoices):
    ARS = 'ARS', 'Pesos argentinos'
    USD = 'USD', 'Dólares estadounidenses'


class RecurringExpense(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, verbose_name='titular', on_delete=models.CASCADE,
        related_name='recurring_expenses',
    )
    household = models.ForeignKey(
        'households.Household', verbose_name='hogar', on_delete=models.CASCADE,
        related_name='recurring_expenses', null=True, blank=True,
    )
    name = models.CharField('nombre', max_length=NAME_MAX_LENGTH)
    category = models.ForeignKey('categories.Category', verbose_name='categoría', on_delete=models.PROTECT)
    amount_kind = models.CharField('tipo de importe', max_length=8, choices=AmountKind)
    # En un variable es el último monto y puede faltar
    amount_cents = models.BigIntegerField('importe en centavos', null=True, blank=True)
    currency = models.CharField('moneda', max_length=3, choices=Currency, default=Currency.ARS)
    frequency = models.CharField('frecuencia', max_length=10, choices=Frequency)
    starts_on = models.DateField('fecha del primer pago')
    # Los pagos anteriores a este día no se reclaman: evita que un gasto con una fecha vieja aparezca vencido.
    tracked_from = models.DateField('se controla desde', default=current_day)
    is_auto_debit = models.BooleanField('débito automático', default=False)
    payment_method = models.ForeignKey(
        'payment_methods.PaymentMethod', verbose_name='medio de pago', on_delete=models.RESTRICT,
        related_name='recurring_expenses', null=True, blank=True,
    )
    # La que sube su titular para reconocerlo; sin ella se ve el ícono de la categoría.
    image = models.ImageField('imagen', upload_to=image_path, blank=True)
    created_at = models.DateTimeField('creado', auto_now_add=True)

    class Meta:
        verbose_name = 'gasto recurrente'
        verbose_name_plural = 'gastos recurrentes'
        ordering = ['created_at']
        constraints = [
            models.CheckConstraint(
                condition=models.Q(amount_kind='fixed', amount_cents__isnull=False, amount_cents__gt=0)
                | models.Q(amount_kind='variable')
                & (models.Q(amount_cents__isnull=True) | models.Q(amount_cents__gt=0)),
                name='recurring_expense_amount_matches_kind',
            ),
            models.CheckConstraint(
                condition=models.Q(is_auto_debit=False) | models.Q(payment_method__isnull=False),
                name='recurring_expense_auto_debit_has_payment_method',
            ),
        ]

    def clean(self) -> None:
        # La API ya lo comprueba; esto cubre el admin, que guarda sin pasar por ella.
        method = self.payment_method
        if method is not None and method.owner_id != self.owner_id:
            raise ValidationError({'payment_method': 'El medio de pago tiene que ser del mismo titular.'})
        if self.is_auto_debit and method is not None and method.kind == 'cash':
            raise ValidationError({'is_auto_debit': 'El efectivo no se debita solo.'})

    def __str__(self) -> str:
        return self.name


class RecurringExpenseAmount(models.Model):
    """Un cambio de importe de un gasto que se repite: a mano (como mucho uno por día) o al pagarlo."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    expense = models.ForeignKey(
        RecurringExpense, verbose_name='gasto', on_delete=models.CASCADE, related_name='amounts',
    )
    amount_cents = models.BigIntegerField('importe en centavos')
    currency = models.CharField('moneda', max_length=3, choices=Currency)
    recorded_on = models.DateField('fecha')
    # El pago que trajo este importe. Vacío si se cambió a mano.
    payment = models.OneToOneField(
        'expenses.Expense', verbose_name='pago', on_delete=models.CASCADE,
        related_name='recurring_amount', null=True, blank=True,
    )
    updated_at = models.DateTimeField('actualizado', auto_now=True)

    class Meta:
        verbose_name = 'importe anterior'
        verbose_name_plural = 'historial de importes'
        ordering = ['-recorded_on', '-updated_at']
        constraints = [
            models.UniqueConstraint(
                fields=['expense', 'recorded_on'], condition=models.Q(payment__isnull=True),
                name='recurring_expense_amount_unique_per_day',
            ),
            models.CheckConstraint(
                condition=models.Q(amount_cents__gt=0), name='recurring_expense_amount_is_positive',
            ),
        ]

    def __str__(self) -> str:
        return f'{self.expense} ({self.recorded_on})'
