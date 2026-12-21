from datetime import date

import pytest

from apps.categories.models import Category
from apps.expenses.models import Expense, InstallmentPlan
from apps.users.models import User

from .month import installment_cents, month_expenses

DECEMBER = date(2026, 12, 1)


def test_the_installments_add_up_to_the_total() -> None:
    shares = [installment_cents(10_000, 3, number) for number in (1, 2, 3)]

    assert shares == [3334, 3333, 3333]
    assert sum(shares) == 10_000


def create(owner: User, spent_on: date, cents: int, installments: int | None = None) -> Expense:
    expense = Expense.objects.create(
        owner=owner, category=Category.objects.get(slug='ocio'), spent_on=spent_on,
        amount_cents=cents, amount_ars_cents=cents,
    )
    if installments:
        InstallmentPlan.objects.create(expense=expense, count=installments, first_month=spent_on.replace(day=1))
    return expense


def summary(month: date) -> list[tuple[int, int | None]]:
    return [(row.ars_cents, row.installment) for row in month_expenses(Expense.objects.all(), month)]


@pytest.mark.django_db
def test_counts_the_expenses_of_the_month_and_the_installments_that_fall_in_it() -> None:
    ana = User.objects.create_user('ana@example.com')
    create(ana, date(2026, 11, 30), 100)
    create(ana, date(2026, 12, 1), 200)
    create(ana, date(2026, 12, 31), 300)
    create(ana, date(2027, 1, 1), 400)
    create(ana, date(2026, 9, 15), 1200, installments=12)
    # La última cuota de esta fue en noviembre
    create(ana, date(2026, 10, 2), 600, installments=2)

    assert summary(DECEMBER) == [(300, None), (200, None), (100, 4)]


@pytest.mark.django_db
def test_the_installments_cross_the_year_and_reach_the_longest_plan() -> None:
    ana = User.objects.create_user('ana@example.com')
    create(ana, date(2026, 12, 31), 6000, installments=60)

    assert summary(date(2027, 1, 1)) == [(100, 2)]
    assert summary(date(2031, 11, 1)) == [(100, 60)]
    assert summary(date(2031, 12, 1)) == []
    assert summary(date(2026, 11, 1)) == []
