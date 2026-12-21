from datetime import date, timedelta
from decimal import Decimal

from django.http import HttpRequest
from ninja import Router, Schema
from ninja.security import django_auth

from .models import FxRate, RateSource

router = Router(auth=django_auth)

# Cubre un fin de semana largo. Más vieja ya no sirve para sugerir: se escribe a mano.
MAX_AGE = timedelta(days=7)


class FxRateOut(Schema):
    source: RateSource
    date: date
    sell: Decimal


@router.get('', response=list[FxRateOut])
def list_fx_rates(request: HttpRequest, on: date) -> list[FxRateOut]:
    """La última cotización de cada fuente hasta ese día."""
    rates = []
    for source in RateSource:
        rate = FxRate.objects.filter(source=source, date__lte=on).order_by('-date').first()
        if rate is not None and on - rate.date <= MAX_AGE:
            rates.append(FxRateOut(source=source, date=rate.date, sell=rate.sell))
    return rates
