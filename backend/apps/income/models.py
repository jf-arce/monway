import uuid

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models

from apps.payment_methods.models import DAY_RANGE, PaymentMethodKind
from apps.recurring_expenses.models import Currency
from apps.recurring_expenses.recurrence import Frequency

IRREGULAR = 'irregular'


class IncomeKind(models.TextChoices):
    SALARY = 'salary', 'Sueldo'
    PENSION = 'pension', 'Jubilación'
    RENT = 'rent', 'Alquiler'
    BENEFIT = 'benefit', 'Asignaciones'
    OTHER = 'other', 'Otro'


class IncomeAmountKind(models.TextChoices):
    FIXED = 'fixed', 'Fijo'
    VARIES = 'varies', 'Variable'


class TaxStatus(models.TextChoices):
    NONE = 'none', 'Sin facturar'
    MONOTRIBUTO = 'monotributo', 'Monotributo'
    REGISTERED = 'registered', 'Responsable inscripto'


class MonotributoCategory(models.TextChoices):
    A = 'A'
    B = 'B'
    C = 'C'
    D = 'D'
    E = 'E'
    F = 'F'
    G = 'G'
    H = 'H'
    I = 'I'
    J = 'J'
    K = 'K'


class IncomeSource(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, verbose_name='titular', on_delete=models.CASCADE,
        related_name='income_sources',
    )
    kind = models.CharField('tipo', max_length=7, choices=IncomeKind)
    name = models.CharField('nombre', max_length=60, blank=True, default='')
    amount_kind = models.CharField('tipo de importe', max_length=6, choices=IncomeAmountKind)
    amount_cents = models.BigIntegerField('importe en centavos', null=True, blank=True)
    currency = models.CharField('moneda', max_length=3, choices=Currency, default=Currency.ARS)
    frequency = models.CharField(
        'frecuencia', max_length=10, choices=[*Frequency.choices, (IRREGULAR, 'Sin fecha fija')],
    )
    starts_on = models.DateField('fecha del primer cobro', null=True, blank=True)
    deposit_to = models.ForeignKey(
        'payment_methods.PaymentMethod', verbose_name='medio de pago', on_delete=models.RESTRICT,
        related_name='income_sources', null=True, blank=True,
    )
    has_bonus = models.BooleanField('cobra aguinaldo', default=False)
    created_at = models.DateTimeField('creado', auto_now_add=True)

    class Meta:
        verbose_name = 'ingreso'
        verbose_name_plural = 'ingresos'
        ordering = ['created_at']
        constraints = [
            models.CheckConstraint(
                condition=models.Q(
                    amount_kind=IncomeAmountKind.FIXED, amount_cents__isnull=False, amount_cents__gt=0,
                ) | (
                    models.Q(amount_kind=IncomeAmountKind.VARIES)
                    & (models.Q(amount_cents__isnull=True) | models.Q(amount_cents__gt=0))
                ),
                name='income_source_amount_matches_kind',
            ),
            models.CheckConstraint(
                condition=models.Q(frequency=IRREGULAR, starts_on__isnull=True)
                | (~models.Q(frequency=IRREGULAR) & models.Q(starts_on__isnull=False)),
                name='income_source_start_matches_frequency',
            ),
            models.CheckConstraint(
                condition=models.Q(has_bonus=False) | models.Q(kind__in=[IncomeKind.SALARY, IncomeKind.PENSION]),
                name='income_source_bonus_only_for_salary_or_pension',
            ),
        ]

    def clean(self) -> None:
        method = self.deposit_to
        if method is not None and method.owner_id != self.owner_id:
            raise ValidationError({'deposit_to': 'El medio de pago tiene que ser del mismo titular.'})
        if method is not None and method.kind == PaymentMethodKind.CREDIT_CARD:
            raise ValidationError({'deposit_to': 'Una tarjeta de crédito no puede recibir ingresos.'})

    def __str__(self) -> str:
        return self.name or self.get_kind_display()


class TaxProfile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.OneToOneField(
        settings.AUTH_USER_MODEL, verbose_name='titular', on_delete=models.CASCADE, related_name='tax_profile',
    )
    status = models.CharField('condición fiscal', max_length=11, choices=TaxStatus, default=TaxStatus.NONE)
    category = models.CharField('categoría', max_length=1, blank=True, choices=MonotributoCategory)
    fee_cents = models.BigIntegerField('cuota en centavos', null=True, blank=True)
    fee_due_day = models.PositiveSmallIntegerField('día de vencimiento de la cuota', null=True, blank=True)
    fee_expense = models.OneToOneField(
        'recurring_expenses.RecurringExpense', verbose_name='gasto de la cuota', on_delete=models.SET_NULL,
        related_name='tax_profile', null=True, blank=True,
    )
    no_income = models.BooleanField('sin ingresos propios', default=False)
    created_at = models.DateTimeField('creado', auto_now_add=True)

    class Meta:
        verbose_name = 'perfil fiscal'
        verbose_name_plural = 'perfiles fiscales'
        constraints = [
            models.CheckConstraint(
                condition=models.Q(status=TaxStatus.MONOTRIBUTO, category__in=MonotributoCategory.values)
                | (~models.Q(status=TaxStatus.MONOTRIBUTO) & models.Q(category='')),
                name='tax_profile_category_matches_status',
            ),
            models.CheckConstraint(
                condition=models.Q(fee_cents__isnull=True) | models.Q(fee_cents__gt=0),
                name='tax_profile_fee_is_positive',
            ),
            models.CheckConstraint(
                condition=models.Q(fee_due_day__isnull=True)
                | models.Q(fee_due_day__gte=DAY_RANGE[0], fee_due_day__lte=DAY_RANGE[1]),
                name='tax_profile_fee_due_day_in_range',
            ),
            models.CheckConstraint(
                condition=models.Q(status=TaxStatus.MONOTRIBUTO)
                | models.Q(fee_cents__isnull=True, fee_due_day__isnull=True),
                name='tax_profile_fee_only_for_monotributo',
            ),
            models.CheckConstraint(
                condition=models.Q(fee_expense__isnull=True)
                | models.Q(fee_cents__isnull=False, fee_due_day__isnull=False),
                name='tax_profile_fee_expense_requires_amount_and_day',
            ),
            models.CheckConstraint(
                condition=models.Q(no_income=False) | models.Q(status=TaxStatus.NONE),
                name='tax_profile_no_income_requires_none_status',
            ),
        ]

    def __str__(self) -> str:
        return str(self.owner)
