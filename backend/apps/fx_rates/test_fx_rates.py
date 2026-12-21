from collections.abc import Iterator
from datetime import UTC, date, datetime
from decimal import Decimal
from typing import Any
from unittest.mock import patch

import pytest
from django.core.management import CommandError, call_command
from django.test import Client

from apps.users.models import User

from .models import FxRate

pytestmark = pytest.mark.django_db

URL = '/api/fx-rates'


def answer(url: str) -> Any:
    if 'dolarapi' in url:
        # Las 2 de la mañana del 8 en UTC todavía es el 7 en Argentina.
        return {'compra': 1400, 'venta': Decimal('1450.5'), 'fechaActualizacion': '2026-12-08T02:00:00.000Z'}
    return [
        {'compra': 900, 'venta': 950, 'fecha': '2024-01-02'},
        {'compra': 1390, 'venta': 1440, 'fecha': '2026-12-04'},
        {'compra': 0, 'venta': 0, 'fecha': '2026-12-05'},
    ]


@pytest.fixture(autouse=True)
def today() -> Iterator[None]:
    with patch('django.utils.timezone.now', return_value=datetime(2026, 12, 7, 15, tzinfo=UTC)):
        yield


@pytest.fixture
def logged(client: Client) -> Client:
    client.force_login(User.objects.create_user('ana@example.com'))
    return client


def test_saves_the_recent_rates_and_running_it_twice_repeats_nothing() -> None:
    with patch('apps.fx_rates.providers.fetch_json', side_effect=answer):
        call_command('update_fx_rates')
        call_command('update_fx_rates')

    saved = FxRate.objects.filter(source='oficial').values_list('date', 'sell')
    assert list(saved) == [(date(2026, 12, 7), Decimal('1450.5')), (date(2026, 12, 4), Decimal(1440))]
    assert FxRate.objects.count() == 4


def test_a_service_down_does_not_lose_the_other_one() -> None:
    def half_down(url: str) -> Any:
        if 'dolarapi' in url:
            raise OSError('sin respuesta')
        return answer(url)

    with patch('apps.fx_rates.providers.fetch_json', side_effect=half_down), pytest.raises(CommandError):
        call_command('update_fx_rates')

    assert FxRate.objects.filter(date=date(2026, 12, 4)).count() == 2


def test_returns_the_last_rate_up_to_that_day(logged: Client) -> None:
    FxRate.objects.create(source='oficial', date=date(2026, 12, 4), buy=1390, sell=1440)
    FxRate.objects.create(source='oficial', date=date(2026, 12, 9), buy=1400, sell=1450)
    FxRate.objects.create(source='tarjeta', date=date(2026, 11, 1), buy=1700, sell=1800)

    body = logged.get(URL, {'on': '2026-12-07'}).json()

    # La de tarjeta es demasiado vieja para sugerirla
    assert [(rate['source'], rate['date'], float(rate['sell'])) for rate in body] == [('oficial', '2026-12-04', 1440)]


def test_requires_a_session(client: Client) -> None:
    assert client.get(URL, {'on': '2026-12-07'}).status_code == 401
