import calendar
from datetime import date, timedelta

from django.db import models


class Frequency(models.TextChoices):
    WEEKLY = 'weekly', 'Semanal'
    BIWEEKLY = 'biweekly', 'Quincenal'
    MONTHLY = 'monthly', 'Mensual'
    BIMONTHLY = 'bimonthly', 'Bimestral'
    QUARTERLY = 'quarterly', 'Trimestral'
    SEMIANNUAL = 'semiannual', 'Semestral'
    ANNUAL = 'annual', 'Anual'


DAYS_PER_PERIOD = {Frequency.WEEKLY: 7, Frequency.BIWEEKLY: 14}
MONTHS_PER_PERIOD = {
    Frequency.MONTHLY: 1,
    Frequency.BIMONTHLY: 2,
    Frequency.QUARTERLY: 3,
    Frequency.SEMIANNUAL: 6,
    Frequency.ANNUAL: 12,
}


def add_months(anchor: date, months: int) -> date:
    index = anchor.year * 12 + anchor.month - 1 + months
    year, month = divmod(index, 12)
    # Si el mes no tiene ese día, va el último.
    return date(year, month + 1, min(anchor.day, calendar.monthrange(year, month + 1)[1]))


def due_date(starts_on: date, frequency: Frequency, period: int) -> date:
    if frequency in DAYS_PER_PERIOD:
        return starts_on + timedelta(days=DAYS_PER_PERIOD[frequency] * period)
    return add_months(starts_on, MONTHS_PER_PERIOD[frequency] * period)


def next_due_on(starts_on: date, frequency: Frequency, today: date) -> date:
    """Primer pago desde `today` inclusive. Cada fecha se calcula desde `starts_on`, no desde la anterior,
    para que un 31 que cae en febrero vuelva a ser 31 en marzo."""
    if starts_on >= today:
        return starts_on
    if frequency in DAYS_PER_PERIOD:
        step = DAYS_PER_PERIOD[frequency]
        period = -(-(today - starts_on).days // step)
    else:
        step = MONTHS_PER_PERIOD[frequency]
        elapsed = (today.year - starts_on.year) * 12 + today.month - starts_on.month
        period = max(elapsed // step, 0)
    while (due := due_date(starts_on, frequency, period)) < today:
        period += 1
    return due


def pending_due_on(starts_on: date, frequency: Frequency, tracked_from: date, last_paid: date | None) -> date:
    """El primer vencimiento sin pagar: el que sigue al último pagado. Puede ser anterior a hoy."""
    first = tracked_from if last_paid is None else max(tracked_from, last_paid + timedelta(days=1))
    return next_due_on(starts_on, frequency, first)


def anchor_for_day(day: int, today: date) -> date:
    """Fecha con ese día exacto en el mes de `today`, o en el último mes anterior que lo tenga (un 31 en febrero
    vuelve a marzo del año anterior si hace falta). Sirve de `starts_on`: `next_due_on` ajusta los meses más cortos."""
    year, month = today.year, today.month
    while day > calendar.monthrange(year, month)[1]:
        year, month = (year, month - 1) if month > 1 else (year - 1, 12)
    return date(year, month, day)
