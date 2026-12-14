from datetime import date

import pytest

from .recurrence import Frequency, anchor_for_day, next_due_on

F = Frequency


@pytest.mark.parametrize(('starts_on', 'frequency', 'today', 'expected'), [
    # Todavía no llegó: es la fecha cargada.
    (date(2027, 1, 5), F.MONTHLY, date(2026, 12, 14), date(2027, 1, 5)),
    # Hoy mismo cuenta como próximo pago.
    (date(2026, 12, 14), F.WEEKLY, date(2026, 12, 14), date(2026, 12, 14)),
    (date(2026, 12, 7), F.WEEKLY, date(2026, 12, 14), date(2026, 12, 14)),
    (date(2026, 12, 6), F.WEEKLY, date(2026, 12, 14), date(2026, 12, 20)),
    (date(2026, 12, 1), F.BIWEEKLY, date(2026, 12, 14), date(2026, 12, 15)),
    (date(2026, 11, 5), F.MONTHLY, date(2026, 12, 14), date(2027, 1, 5)),
    (date(2026, 11, 14), F.MONTHLY, date(2026, 12, 14), date(2026, 12, 14)),
    (date(2026, 1, 10), F.BIMONTHLY, date(2026, 12, 14), date(2027, 1, 10)),
    (date(2026, 1, 20), F.QUARTERLY, date(2026, 12, 14), date(2027, 1, 20)),
    (date(2026, 1, 5), F.SEMIANNUAL, date(2026, 12, 14), date(2027, 1, 5)),
    (date(2024, 3, 1), F.ANNUAL, date(2026, 12, 14), date(2027, 3, 1)),
    # Una fecha inicial de hace años.
    (date(2020, 6, 15), F.MONTHLY, date(2026, 12, 14), date(2026, 12, 15)),
])
def test_next_due_on(starts_on: date, frequency: Frequency, today: date, expected: date) -> None:
    assert next_due_on(starts_on, frequency, today) == expected


def test_a_day_the_month_does_not_have_goes_to_the_last_one() -> None:
    assert next_due_on(date(2026, 1, 31), F.MONTHLY, date(2026, 2, 1)) == date(2026, 2, 28)
    assert next_due_on(date(2026, 1, 31), F.MONTHLY, date(2026, 4, 2)) == date(2026, 4, 30)


def test_the_day_comes_back_after_a_short_month() -> None:
    assert next_due_on(date(2026, 1, 31), F.MONTHLY, date(2026, 3, 1)) == date(2026, 3, 31)


def test_leap_years() -> None:
    assert next_due_on(date(2024, 2, 29), F.ANNUAL, date(2025, 1, 1)) == date(2025, 2, 28)
    assert next_due_on(date(2024, 2, 29), F.ANNUAL, date(2028, 1, 1)) == date(2028, 2, 29)
    assert next_due_on(date(2026, 1, 30), F.MONTHLY, date(2028, 2, 1)) == date(2028, 2, 29)


def test_the_year_rolls_over() -> None:
    assert next_due_on(date(2026, 11, 30), F.BIMONTHLY, date(2026, 12, 1)) == date(2027, 1, 30)
    assert next_due_on(date(2026, 12, 31), F.MONTHLY, date(2027, 1, 1)) == date(2027, 1, 31)


@pytest.mark.parametrize(('day', 'today', 'expected'), [
    (20, date(2026, 5, 10), date(2026, 5, 20)),
    (5, date(2026, 5, 10), date(2026, 5, 5)),
    (31, date(2026, 5, 10), date(2026, 5, 31)),
    (31, date(2026, 6, 10), date(2026, 5, 31)),
    (31, date(2026, 2, 10), date(2026, 1, 31)),
    (31, date(2026, 1, 15), date(2026, 1, 31)),
    (30, date(2026, 3, 1), date(2026, 3, 30)),
    (29, date(2025, 2, 10), date(2025, 1, 29)),
    (29, date(2024, 2, 10), date(2024, 2, 29)),
])
def test_anchor_for_day_keeps_the_exact_day(day: int, today: date, expected: date) -> None:
    assert anchor_for_day(day, today) == expected
