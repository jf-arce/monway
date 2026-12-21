from __future__ import annotations

import uuid
from collections.abc import Iterator
from datetime import date
from typing import TYPE_CHECKING
from unittest.mock import patch

import pytest
from django.test import Client

from apps.households.models import Household, HouseholdMember, Role
from apps.payment_methods.models import PaymentMethod
from apps.users.models import User

from .conftest import PERSONAL, household_url
from .models import Expense, InstallmentPlan

if TYPE_CHECKING:
    from django.test.client import _MonkeyPatchedWSGIResponse

pytestmark = pytest.mark.django_db

Payload = dict[str, object]
Team = dict[Role, HouseholdMember]


@pytest.fixture(autouse=True)
def today() -> Iterator[None]:
    with patch('django.utils.timezone.localdate', return_value=date(2026, 12, 7)):
        yield


@pytest.fixture
def logged(client: Client, ana: User) -> Client:
    client.force_login(ana)
    return client


def post(client: Client, payload: Payload, url: str = PERSONAL) -> _MonkeyPatchedWSGIResponse:
    return client.post(url, payload, content_type='application/json')


def patch_expense(client: Client, url: str, payload: Payload) -> _MonkeyPatchedWSGIResponse:
    return client.patch(url, payload, content_type='application/json')


def error_field(response: _MonkeyPatchedWSGIResponse) -> str:
    assert response.status_code == 422, response.content
    return response.json()['detail'][0]['loc'][-1]


def test_requires_a_session_and_csrf(client: Client, ana: User, payload: Payload) -> None:
    assert post(client, payload).status_code == 401
    assert client.get(f'{PERSONAL}/{uuid.uuid4()}').status_code == 401
    strict = Client(enforce_csrf_checks=True)
    strict.force_login(ana)
    assert post(strict, payload).status_code == 403


def test_creates_a_personal_expense(logged: Client, ana: User, visa: PaymentMethod, payload: Payload) -> None:
    response = post(logged, payload | {'note': ' Coto ', 'payment_method_id': str(visa.id)})

    assert response.status_code == 201
    body = response.json()
    assert body['note'] == 'Coto'
    assert body['amount_ars_cents'] == 1250000
    assert body['fx_rate'] is None and body['fx_source'] is None
    assert body['payment_method'] == {
        'id': str(visa.id), 'kind': 'credit_card', 'name': 'Visa', 'provider': '', 'bank': ''
    }
    assert body['paid_by'] is None and body['is_mine'] and body['can_edit']
    assert logged.get(f'{PERSONAL}/{body["id"]}').json() == body
    assert Expense.objects.get().owner == ana


def test_repeating_the_client_id_returns_the_same_expense(logged: Client, payload: Payload) -> None:
    payload['client_id'] = str(uuid.uuid4())

    first, second = post(logged, payload), post(logged, payload)

    assert (first.status_code, second.status_code) == (201, 200)
    assert first.json() == second.json()
    assert Expense.objects.count() == 1


@pytest.mark.parametrize(('changes', 'field'), [
    ({'amount_cents': 0}, 'amount_cents'),
    ({'amount_cents': 10.5}, 'amount_cents'),
    ({'spent_on': '2026-12-08'}, 'spent_on'),
    ({'spent_on': '1999-12-31'}, 'spent_on'),
    ({'category_id': str(uuid.uuid4())}, 'category_id'),
    ({'payment_method_id': str(uuid.uuid4())}, 'payment_method_id'),
    ({'paid_by_id': str(uuid.uuid4())}, 'paid_by_id'),
    ({'installments': 3}, 'installments'),
    ({'note': 'tarjeta 4509 9535 6623 3704'}, 'note'),
    ({'fx_rate': '1450'}, 'fx_rate'),
])
def test_rejects_invalid_data(logged: Client, payload: Payload, changes: Payload, field: str) -> None:
    assert error_field(post(logged, payload | changes)) == field
    assert not Expense.objects.exists()


def test_a_note_can_have_several_short_numbers(logged: Client, payload: Payload) -> None:
    assert post(logged, payload | {'note': 'Del 01/12/2026 al 07/12/2026'}).status_code == 201


def test_a_dollar_expense_keeps_its_rate_and_rounds_the_pesos(logged: Client, payload: Payload) -> None:
    usd = payload | {'currency': 'USD', 'amount_cents': 333, 'fx_rate': '1649.75', 'fx_source': 'oficial'}

    body = post(logged, usd).json()

    # 333 × 1649,75 = 549.366,75
    assert body['amount_ars_cents'] == 549367
    assert body['fx_source'] == 'oficial'
    assert float(body['fx_rate']) == 1649.75


@pytest.mark.parametrize('changes', [
    {},
    {'fx_rate': '0', 'fx_source': 'manual'},
    {'fx_rate': '99999999', 'fx_source': 'manual', 'amount_cents': 10**14},
    {'fx_rate': '0.0001', 'fx_source': 'manual', 'amount_cents': 1},
])
def test_a_dollar_expense_needs_a_sensible_rate(logged: Client, payload: Payload, changes: Payload) -> None:
    assert post(logged, payload | {'currency': 'USD'} | changes).status_code == 422


def test_installments_only_with_a_credit_card(
    logged: Client, ana: User, visa: PaymentMethod, payload: Payload
) -> None:
    cash = PaymentMethod.objects.create(owner=ana, kind='cash', name='Efectivo')
    assert error_field(post(logged, payload | {'installments': 3, 'payment_method_id': str(cash.id)})) == 'installments'

    body = post(logged, payload | {'installments': 3, 'payment_method_id': str(visa.id)}).json()

    assert body['installments'] == 3
    assert InstallmentPlan.objects.get().first_month == date(2026, 12, 1)


def test_editing_replaces_everything_including_the_plan(
    logged: Client, visa: PaymentMethod, payload: Payload
) -> None:
    created = post(logged, payload | {'installments': 3, 'payment_method_id': str(visa.id)}).json()
    url = f'{PERSONAL}/{created["id"]}'
    in_november = payload | {'installments': 6, 'payment_method_id': str(visa.id), 'spent_on': '2026-11-30'}

    assert patch_expense(logged, url, in_november).json()['installments'] == 6
    assert InstallmentPlan.objects.get().first_month == date(2026, 11, 1)

    body = patch_expense(logged, url, payload | {'note': 'Al final, contado'}).json()
    assert body['installments'] is None and body['payment_method'] is None
    assert not InstallmentPlan.objects.exists()


def test_an_expense_is_not_one_off_unless_it_says_so(logged: Client, payload: Payload) -> None:
    created = post(logged, payload).json()
    assert created['is_one_off'] is False

    url = f'{PERSONAL}/{created["id"]}'
    assert patch_expense(logged, url, payload | {'is_one_off': True}).json()['is_one_off'] is True
    assert logged.get(url).json()['is_one_off'] is True


def test_deletes_an_expense(logged: Client, payload: Payload) -> None:
    url = f'{PERSONAL}/{post(logged, payload).json()["id"]}'

    assert logged.delete(url).status_code == 204
    assert logged.get(url).status_code == 404


def test_nobody_reaches_another_persons_expense(
    logged: Client, casa: Household, team: Team, payload: Payload
) -> None:
    expense_id = post(logged, payload).json()['id']
    logged.force_login(team[Role.OWNER].user)

    for base in (PERSONAL, household_url(casa)):
        url = f'{base}/{expense_id}'
        assert logged.get(url).status_code == 404
        assert patch_expense(logged, url, payload).status_code == 404
        assert logged.delete(url).status_code == 404


def test_somebody_else_cannot_use_my_payment_method(
    client: Client, casa: Household, team: Team, visa: PaymentMethod, payload: Payload
) -> None:
    client.force_login(team[Role.MEMBER].user)

    for url in (PERSONAL, household_url(casa)):
        assert error_field(post(client, payload | {'payment_method_id': str(visa.id)}, url)) == 'payment_method_id'


def test_a_payment_method_in_use_cannot_be_deleted(logged: Client, visa: PaymentMethod, payload: Payload) -> None:
    post(logged, payload | {'payment_method_id': str(visa.id)})

    response = logged.delete(f'/api/personal/payment-methods/{visa.id}')

    assert response.status_code == 409
    assert response.json()['detail'] == 'Lo usa 1 gasto.'
