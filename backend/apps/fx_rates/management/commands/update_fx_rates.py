from argparse import ArgumentParser
from datetime import timedelta

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from apps.fx_rates.refresh import refresh_rates

DEFAULT_DAYS = 30


class Command(BaseCommand):
    help = 'Guarda las cotizaciones del dólar (oficial y tarjeta). Correrlo dos veces no duplica nada.'

    def add_arguments(self, parser: ArgumentParser) -> None:
        parser.add_argument('--days', type=int, default=DEFAULT_DAYS, help='Cuántos días para atrás completar.')

    def handle(self, *args: object, days: int, **options: object) -> None:
        failed = refresh_rates(timezone.localdate() - timedelta(days=days))
        if failed:
            raise CommandError('No se pudieron actualizar: ' + '; '.join(failed))
        self.stdout.write('Cotizaciones actualizadas.')
