from collections.abc import Iterator
from datetime import date
from unittest.mock import patch

import pytest
from django.test import Client
from pytest_django import DjangoAssertNumQueries

from apps.households.models import Household, HouseholdMember, Role
from apps.payment_methods.models import PaymentMethod
from apps.users.models import User

from .conftest import PERSONAL, household_url
from .test_api import post

pytestmark = pytest.mark.django_db

Payload = dict[str, object]


@pytest.fixture(autouse=True)
def today() -> Iterator[None]:
    with patch('django.utils.timezone.localdate', return_value=date(2026, 12, 7)):
        yield


def test_lists_the_month_with_its_totals(client: Client, ana: User, visa: PaymentMethod, payload: Payload) -> None:
    client.force_login(ana)
    in_installments = {'payment_method_id': str(visa.id), 'installments': 12}
    post(client, payload | {'amount_cents': 3000})
    post(client, payload | {'amount_cents': 500, 'spent_on': '2026-12-02'})
    post(client, payload | in_installments | {'amount_cents': 12000, 'spent_on': '2026-09-15'})

    body = client.get(PERSONAL, {'month': '2026-12'}).json()

    rows = [(row['spent_on'], row['month_ars_cents'], row['installment']) for row in body['expenses']]
    assert rows == [('2026-12-07', 3000, None), ('2026-12-02', 500, None), ('2026-09-15', 1000, 4)]
    assert body['expenses'][2]['amount_cents'] == 12000
    assert (body['total_ars_cents'], body['today_ars_cents']) == (4500, 3000)

    november = client.get(PERSONAL, {'month': '2026-11'}).json()
    assert (november['total_ars_cents'], november['today_ars_cents']) == (1000, None)


def test_each_space_lists_only_its_own(
    client: Client, casa: Household, team: dict[Role, HouseholdMember], payload: Payload
) -> None:
    client.force_login(team[Role.MEMBER].user)
    post(client, payload | {'note': 'Mío'})
    post(client, payload | {'note': 'De casa'}, household_url(casa))

    def notes(url: str) -> list[str]:
        return [row['note'] for row in client.get(url, {'month': '2026-12'}).json()['expenses']]

    assert notes(PERSONAL) == ['Mío']
    assert notes(household_url(casa)) == ['De casa']
    client.force_login(team[Role.VIEWER].user)
    assert notes(PERSONAL) == []
    assert notes(household_url(casa)) == ['De casa']


@pytest.mark.parametrize('month', ['', '2026', '2026-13', '2026-1', '1999-12'])
def test_rejects_an_invalid_month(client: Client, ana: User, month: str) -> None:
    client.force_login(ana)

    assert client.get(PERSONAL, {'month': month}).status_code == 422


def test_the_list_does_not_query_per_expense(
    client: Client, ana: User, visa: PaymentMethod, payload: Payload,
    django_assert_num_queries: DjangoAssertNumQueries,
) -> None:
    client.force_login(ana)
    for _ in range(3):
        post(client, payload | {'payment_method_id': str(visa.id)})

    # Sesión, usuario y la lista
    with django_assert_num_queries(3):
        client.get(PERSONAL, {'month': '2026-12'})


def test_splits_the_personal_month_by_kind(client: Client, ana: User, visa: PaymentMethod, payload: Payload) -> None:
    client.force_login(ana)
    post(client, payload | {'amount_cents': 3000})
    post(client, payload | {
        'amount_cents': 200, 'currency': 'USD', 'fx_rate': '1000', 'fx_source': 'manual', 'spent_on': '2026-12-02',
    })
    post(client, payload | {
        'amount_cents': 1200, 'payment_method_id': str(visa.id), 'installments': 12, 'spent_on': '2026-11-15',
    })
    recurring = client.post('/api/personal/recurring-expenses', {
        'name': 'Luz', 'category_id': payload['category_id'], 'currency': 'ARS', 'frequency': 'monthly',
        'starts_on': '2026-12-07', 'amount_kind': 'fixed', 'amount_cents': 5000,
    }, content_type='application/json').json()['id']
    paid = client.post(f'/api/personal/recurring-expenses/{recurring}/payments', payload | {
        'amount_cents': 5000, 'due_on': '2026-12-07',
    }, content_type='application/json')
    assert paid.status_code == 201

    def totals() -> tuple[int, int, int, int]:
        body = client.get(PERSONAL, {'month': '2026-12'}).json()
        return (
            body['total_ars_cents'], body['daily_ars_cents'], body['recurring_ars_cents'], body['today_daily_ars_cents'],
        )

    assert totals() == (208100, 203100, 5000, 3000)

    client.delete(f'/api/personal/recurring-expenses/{recurring}')
    assert totals() == (208100, 203100, 5000, 3000)

    november = client.get(PERSONAL, {'month': '2026-11'}).json()
    assert (november['daily_ars_cents'], november['recurring_ars_cents'], november['today_daily_ars_cents']) == (100, 0, None)


def test_a_household_month_has_no_split(client: Client, casa: Household, team: dict[Role, HouseholdMember]) -> None:
    client.force_login(team[Role.MEMBER].user)

    body = client.get(household_url(casa), {'month': '2026-12'}).json()

    assert (body['daily_ars_cents'], body['recurring_ars_cents'], body['today_daily_ars_cents']) == (None, None, None)
