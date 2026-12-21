from argparse import ArgumentParser
from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.fx_rates.models import FxRate, RateSource
from apps.fx_rates.providers import Quote, past_quotes, todays_quote

DEFAULT_DAYS = 30


class Command(BaseCommand):
    help = 'Guarda las cotizaciones del dólar (oficial y tarjeta). Correrlo dos veces no duplica nada.'

    def add_arguments(self, parser: ArgumentParser) -> None:
        parser.add_argument('--days', type=int, default=DEFAULT_DAYS, help='Cuántos días para atrás completar.')

    def handle(self, *args: object, days: int, **options: object) -> None:
        since = timezone.localdate() - timedelta(days=days)
        failed = []
        for source in RateSource:
            # Si un servicio falla, igual se guarda lo que dio el otro.
            for name, fetch in (
                ('ArgentinaDatos', lambda source=source: past_quotes(source, since)),
                ('DolarAPI', lambda source=source: [todays_quote(source)]),
            ):
                try:
                    quotes = fetch()
                except (OSError, ValueError, KeyError, TypeError, ArithmeticError) as error:
                    failed.append(f'{name} ({source.value}): {error}')
                    continue
                save(quotes)
                self.stdout.write(f'{name} ({source.value}): {len(quotes)}')
        if failed:
            raise CommandError('No se pudieron actualizar: ' + '; '.join(failed))


def save(quotes: list[Quote]) -> None:
    FxRate.objects.bulk_create(
        [FxRate(source=q.source, date=q.date, buy=q.buy, sell=q.sell, fetched_at=timezone.now()) for q in quotes],
        update_conflicts=True,
        unique_fields=['source', 'date'],
        update_fields=['buy', 'sell', 'fetched_at'],
    )
