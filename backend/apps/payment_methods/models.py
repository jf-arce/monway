import re
import uuid

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import RegexValidator
from django.db import models

NAME_MAX_LENGTH = 40
# Con 13 dígitos o más ya puede ser un número de tarjeta completo.
FULL_NUMBER_DIGITS = 13
DAY_RANGE = (1, 31)
CASH_NAME = 'Efectivo'

last4_validator = RegexValidator(r'^\d{4}$', 'Escribí exactamente 4 dígitos.')


FULL_NUMBER_MESSAGE = 'No escribas el número completo, alcanza con el nombre y los últimos 4 dígitos.'


def has_full_number(value: str) -> bool:
    return len(re.sub(r'\D', '', value)) >= FULL_NUMBER_DIGITS


def reject_full_number(value: str) -> None:
    if has_full_number(value):
        raise ValidationError(FULL_NUMBER_MESSAGE)


class PaymentMethodKind(models.TextChoices):
    ACCOUNT = 'account', 'Cuenta'
    CREDIT_CARD = 'credit_card', 'Tarjeta de crédito'
    WALLET = 'wallet', 'Billetera'
    CASH = 'cash', 'Efectivo'


class WalletProvider(models.TextChoices):
    MERCADO_PAGO = 'mercado_pago', 'Mercado Pago'
    UALA = 'uala', 'Ualá'
    NARANJA_X = 'naranja_x', 'Naranja X'
    PERSONAL_PAY = 'personal_pay', 'Personal Pay'
    CUENTA_DNI = 'cuenta_dni', 'Cuenta DNI'
    MODO = 'modo', 'MODO'
    BRUBANK = 'brubank', 'Brubank'
    CLARO_PAY = 'claro_pay', 'Claro Pay'
    PREX = 'prex', 'Prex'
    ARQ = 'arq', 'ARQ (DolarApp)'
    LEMON = 'lemon', 'Lemon'
    BELO = 'belo', 'Belo'
    RIPIO = 'ripio', 'Ripio'
    BUENBIT = 'buenbit', 'Buenbit'
    BINANCE = 'binance', 'Binance'
    LETSBIT = 'letsbit', 'Letsbit'
    ASTROPAY = 'astropay', 'AstroPay'
    PAYPAL = 'paypal', 'PayPal'
    WISE = 'wise', 'Wise'
    PAYONEER = 'payoneer', 'Payoneer'


class CardBrand(models.TextChoices):
    VISA = 'visa', 'Visa'
    MASTERCARD = 'mastercard', 'Mastercard'
    AMERICAN_EXPRESS = 'american_express', 'American Express'
    NARANJA = 'naranja', 'Naranja'
    CABAL = 'cabal', 'Cabal'
    DINERS_CLUB = 'diners_club', 'Diners Club'
    MAESTRO = 'maestro', 'Maestro'


class Bank(models.TextChoices):
    NACION = 'nacion', 'Banco Nación'
    PROVINCIA = 'provincia', 'Banco Provincia'
    CIUDAD = 'ciudad', 'Banco Ciudad'
    GALICIA = 'galicia', 'Galicia'
    SANTANDER = 'santander', 'Santander'
    BBVA = 'bbva', 'BBVA'
    MACRO = 'macro', 'Macro'
    ICBC = 'icbc', 'ICBC'
    HSBC = 'hsbc', 'HSBC'
    ITAU = 'itau', 'Itaú'
    SUPERVIELLE = 'supervielle', 'Supervielle'
    PATAGONIA = 'patagonia', 'Banco Patagonia'
    CREDICOOP = 'credicoop', 'Credicoop'
    COMAFI = 'comafi', 'Comafi'
    HIPOTECARIO = 'hipotecario', 'Banco Hipotecario'


class PaymentMethod(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='payment_methods'
    )
    kind = models.CharField('tipo', max_length=12, choices=PaymentMethodKind)
    name = models.CharField('nombre', max_length=NAME_MAX_LENGTH, validators=[reject_full_number])
    # Marca o billetera elegida de la lista. Vacío es "Otra": el nombre lo escribe la persona.
    provider = models.CharField(
        'proveedor', max_length=16, blank=True, choices=[*WalletProvider.choices, *CardBrand.choices]
    )
    # Banco de una cuenta o emisor de una tarjeta. Vacío si la persona no lo eligió.
    bank = models.CharField('banco', max_length=16, blank=True, choices=Bank)
    last4 = models.CharField('últimos 4 dígitos', max_length=4, blank=True, validators=[last4_validator])
    closing_day = models.PositiveSmallIntegerField('día de cierre', null=True, blank=True)
    due_day = models.PositiveSmallIntegerField('día de vencimiento', null=True, blank=True)
    created_at = models.DateTimeField('creado', auto_now_add=True)

    class Meta:
        verbose_name = 'medio de pago'
        verbose_name_plural = 'medios de pago'
        ordering = ['created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['owner'], condition=models.Q(kind='cash'), name='single_cash_per_owner'
            ),
            models.CheckConstraint(
                condition=models.Q(closing_day__isnull=True)
                | models.Q(closing_day__gte=DAY_RANGE[0], closing_day__lte=DAY_RANGE[1]),
                name='payment_method_closing_day_in_range',
            ),
            models.CheckConstraint(
                condition=models.Q(due_day__isnull=True)
                | models.Q(due_day__gte=DAY_RANGE[0], due_day__lte=DAY_RANGE[1]),
                name='payment_method_due_day_in_range',
            ),
            # Los días de cierre y vencimiento son solo de las tarjetas.
            models.CheckConstraint(
                condition=models.Q(kind='credit_card')
                | models.Q(closing_day__isnull=True, due_day__isnull=True),
                name='payment_method_days_only_in_cards',
            ),
            # Las billeteras eligen de una lista y las tarjetas de otra; el resto no tiene proveedor.
            models.CheckConstraint(
                condition=models.Q(provider='')
                | models.Q(kind='wallet', provider__in=WalletProvider.values)
                | models.Q(kind='credit_card', provider__in=CardBrand.values),
                name='payment_method_provider_matches_kind',
            ),
            models.CheckConstraint(
                condition=models.Q(bank='') | models.Q(kind__in=['account', 'credit_card'], bank__in=Bank.values),
                name='payment_method_bank_only_in_accounts_and_cards',
            ),
            models.CheckConstraint(
                condition=~models.Q(kind='cash') | models.Q(last4=''),
                name='payment_method_cash_has_no_last4',
            ),
        ]

    def __str__(self) -> str:
        return self.name
