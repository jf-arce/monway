from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from functools import partial

from django.core.cache import cache
from django.utils import timezone

from .models import FxRate, RateSource
from .providers import Quote, past_quotes, todays_quotes

# Cubre un fin de semana largo. Más vieja ya no sirve para sugerir: se escribe a mano.
MAX_AGE = timedelta(days=7)
# Más atrás no se busca sola: se completa con `update_fx_rates --days`.
MAX_LOOKBACK = timedelta(days=365)

WAIT_SECONDS = 60 * 60
WAIT_AFTER_FAILURE_SECONDS = 5 * 60


def refresh_rates(since: date) -> list[str]:
    """Trae y guarda las cotizaciones desde ese día. Devuelve los servicios que fallaron."""
    fetches: dict[str, Callable[[], list[Quote]]] = {}
    for source in RateSource:
        fetches[f'ArgentinaDatos ({source.value})'] = partial(past_quotes, source, since)
        fetches[f'DolarAPI ({source.value})'] = partial(todays_quotes, source)

    failed = []
    # A la vez, porque puede haber una persona esperando el formulario.
    with ThreadPoolExecutor(max_workers=len(fetches)) as pool:
        futures = {name: pool.submit(fetch) for name, fetch in fetches.items()}
        for name, future in futures.items():
            # Si un servicio falla, igual se guarda lo que dieron los otros.
            try:
                quotes = future.result()
            except (OSError, ValueError, KeyError, TypeError, ArithmeticError) as error:
                failed.append(f'{name}: {error}')
                continue
            save(quotes)
    return failed


def ensure_rates(on: date) -> None:
    """Busca las cotizaciones de ese día si faltan. Las de hoy cambian, así que se renuevan cada hora."""
    today = timezone.localdate()
    if not today - MAX_LOOKBACK <= on <= today:
        return
    if on < today and FxRate.objects.filter(date=on).count() == len(RateSource):
        return
    # Un día sin cotización (un feriado) no debe volver a pedirse en cada consulta.
    key = f'fx-rates-refresh-{on}'
    if not cache.add(key, True, WAIT_SECONDS):
        return
    if refresh_rates(on - MAX_AGE):
        cache.set(key, True, WAIT_AFTER_FAILURE_SECONDS)


def save(quotes: list[Quote]) -> None:
    FxRate.objects.bulk_create(
        [FxRate(source=q.source, date=q.date, buy=q.buy, sell=q.sell, fetched_at=timezone.now()) for q in quotes],
        update_conflicts=True,
        unique_fields=['source', 'date'],
        update_fields=['buy', 'sell', 'fetched_at'],
    )
