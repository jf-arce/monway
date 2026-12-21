import uuid

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models

from .recurrence import Frequency

NAME_MAX_LENGTH = 60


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
    is_auto_debit = models.BooleanField('débito automático', default=False)
    payment_method = models.ForeignKey(
        'payment_methods.PaymentMethod', verbose_name='medio de pago', on_delete=models.RESTRICT,
        related_name='recurring_expenses', null=True, blank=True,
    )
    created_at = models.DateTimeField('creado', auto_now_add=True)

    class Meta:
        verbose_name = 'gasto'
        verbose_name_plural = 'gastos'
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
