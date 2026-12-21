"""Cotizaciones de dos servicios públicos y no oficiales: DolarAPI da la del momento y ArgentinaDatos, las pasadas."""
import json
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from typing import Any
from urllib.request import Request, urlopen

from django.utils import timezone

from .models import RateSource

TODAY_URL = 'https://dolarapi.com/v1/dolares/{source}'
HISTORY_URL = 'https://api.argentinadatos.com/v1/cotizaciones/dolares/{source}'
TIMEOUT_SECONDS = 5


@dataclass(frozen=True)
class Quote:
    source: RateSource
    date: date
    buy: Decimal
    sell: Decimal


def fetch_json(url: str) -> Any:
    # Algunos servicios rechazan el agente por defecto de urllib.
    request = Request(url, headers={'User-Agent': 'fx-rates/1.0', 'Accept': 'application/json'})
    with urlopen(request, timeout=TIMEOUT_SECONDS) as response:
        # Los decimales se leen directo como Decimal, sin pasar por float.
        return json.loads(response.read(), parse_float=Decimal)


def quote_of(source: RateSource, day: date, row: dict[str, Any]) -> Quote:
    return Quote(source=source, date=day, buy=Decimal(row['compra']), sell=Decimal(row['venta']))


def todays_quotes(source: RateSource) -> list[Quote]:
    row = fetch_json(TODAY_URL.format(source=source.value))
    updated_at = datetime.fromisoformat(row['fechaActualizacion'])
    return [quote_of(source, timezone.localdate(updated_at), row)]


def past_quotes(source: RateSource, since: date) -> list[Quote]:
    rows = fetch_json(HISTORY_URL.format(source=source.value))
    quotes = [quote_of(source, date.fromisoformat(row['fecha']), row) for row in rows]
    return [quote for quote in quotes if quote.date >= since and quote.buy > 0 and quote.sell > 0]
