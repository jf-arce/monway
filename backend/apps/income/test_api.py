from __future__ import annotations

import uuid
from datetime import date
from typing import TYPE_CHECKING
from unittest.mock import patch

import pytest
from django.test import Client

from apps.households.models import Household, HouseholdMember, Role
from apps.payment_methods.models import PaymentMethod
from apps.users.models import User

from .models import IncomeSource, TaxProfile

if TYPE_CHECKING:
    from django.test.client import _MonkeyPatchedWSGIResponse

URL = '/api/personal/income-sources'
STARTS_ON = date(2026, 1, 31)

pytestmark = pytest.mark.django_db


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


@pytest.fixture
def logged(client: Client, ana: User) -> Client:
    client.force_login(ana)
    return client


@pytest.fixture
def payload() -> dict[str, object]:
    return {'kind': 'salary', 'amount_kind': 'varies', 'frequency': 'irregular'}


@pytest.fixture
def income(ana: User) -> IncomeSource:
    return IncomeSource.objects.create(
        owner=ana, kind='salary', frequency='monthly', starts_on=STARTS_ON,
        amount_kind='fixed', amount_cents=1200,
    )


def post(client: Client, payload: dict[str, object]) -> _MonkeyPatchedWSGIResponse:
    return client.post(URL, payload, content_type='application/json')


def test_requires_a_session(client: Client, payload: dict[str, object], income: IncomeSource) -> None:
    assert client.get(URL).status_code == 401
    assert post(client, payload).status_code == 401
    assert client.patch(f'{URL}/{income.id}', payload, content_type='application/json').status_code == 401
    assert client.delete(f'{URL}/{income.id}').status_code == 401


def test_writes_without_csrf_get_403(ana: User, payload: dict[str, object], income: IncomeSource) -> None:
    client = Client(enforce_csrf_checks=True)
    client.force_login(ana)

    assert post(client, payload).status_code == 403
    assert client.patch(f'{URL}/{income.id}', payload, content_type='application/json').status_code == 403
    assert client.delete(f'{URL}/{income.id}').status_code == 403


def test_creates_and_lists_only_my_income_sources(
    logged: Client, ana: User, payload: dict[str, object], income: IncomeSource
) -> None:
    income.owner = User.objects.create_user('beto@example.com')
    income.save()
    account = PaymentMethod.objects.create(owner=ana, kind='account', name='Cuenta')

    with patch('apps.income.api.timezone.localdate', return_value=date(2026, 2, 15)):
        fixed = post(logged, payload | {
            'name': ' Sueldo ', 'amount_kind': 'fixed', 'amount_cents': 1200, 'currency': 'USD',
            'frequency': 'monthly', 'starts_on': STARTS_ON.isoformat(), 'has_bonus': True,
            'deposit_to_id': str(account.id),
        })
        varies = post(logged, payload)
        listing = logged.get(URL)

    assert fixed.status_code == varies.status_code == 201
    assert fixed.json() | {'id': None} == {
        'id': None, 'kind': 'salary', 'name': 'Sueldo', 'amount_kind': 'fixed', 'amount_cents': 1200,
        'currency': 'USD', 'frequency': 'monthly', 'starts_on': '2026-01-31', 'next_due_on': '2026-02-28',
        'deposit_to_id': str(account.id), 'has_bonus': True,
    }
    assert varies.json() | {'id': None} == {
        'id': None, 'kind': 'salary', 'name': '', 'amount_kind': 'varies', 'amount_cents': None,
        'currency': 'ARS', 'frequency': 'irregular', 'starts_on': None, 'next_due_on': None,
        'deposit_to_id': None, 'has_bonus': False,
    }
    assert listing.json() == [fixed.json(), varies.json()]


def test_edits_and_deletes_an_income(logged: Client, payload: dict[str, object], income: IncomeSource) -> None:
    url = f'{URL}/{income.id}'
    response = logged.patch(url, payload | {'amount_cents': 1800}, content_type='application/json')

    assert response.status_code == 200
    assert response.json()['amount_cents'] == 1800
    income.refresh_from_db()
    assert (income.amount_kind, income.amount_cents, income.frequency, income.starts_on) == (
        'varies', 1800, 'irregular', None,
    )

    assert logged.delete(url).status_code == 204
    assert not IncomeSource.objects.filter(id=income.id).exists()


def test_someone_elses_or_unknown_id_is_404(logged: Client, payload: dict[str, object], income: IncomeSource) -> None:
    income.owner = User.objects.create_user('beto@example.com')
    income.save()

    for income_id in (income.id, uuid.uuid4()):
        url = f'{URL}/{income_id}'
        assert logged.patch(url, payload, content_type='application/json').status_code == 404
        assert logged.delete(url).status_code == 404
    assert IncomeSource.objects.filter(id=income.id, amount_kind='fixed').exists()


def test_there_is_no_route_under_a_household(logged: Client, ana: User) -> None:
    casa = Household.objects.create(name='Casa')
    HouseholdMember.objects.create(household=casa, user=ana, role=Role.OWNER)

    assert logged.get(f'/api/households/{casa.id}/income-sources').status_code == 404


@pytest.mark.parametrize('amount_kind', ['fixed', 'varies'])
@pytest.mark.parametrize('amount_cents', [0, -1, 1.5, 1200.0, '1200', True, 10**14 + 1])
def test_rejects_invalid_amounts(
    logged: Client, payload: dict[str, object], amount_kind: str, amount_cents: object
) -> None:
    assert post(logged, payload | {'amount_kind': amount_kind, 'amount_cents': amount_cents}).status_code == 422


@pytest.mark.parametrize('fields', [
    {'amount_kind': 'fixed'},
    {'amount_kind': 'fixed', 'amount_cents': None},
    {'extra_field': True},
    {'frequency': 'daily'},
    {'currency': 'EUR'},
    {'name': 'x' * 61},
    {'frequency': 'monthly', 'starts_on': '2026-01-31T00:00:00Z'},
])
def test_rejects_invalid_bodies(logged: Client, payload: dict[str, object], fields: dict[str, object]) -> None:
    assert post(logged, payload | fields).status_code == 422


@pytest.mark.parametrize(('fields', 'field'), [
    ({'starts_on': '2026-01-31'}, 'starts_on'),
    ({'frequency': 'monthly'}, 'starts_on'),
    ({'kind': 'rent', 'has_bonus': True}, 'has_bonus'),
])
def test_rejects_incompatible_fields(
    logged: Client, payload: dict[str, object], fields: dict[str, object], field: str
) -> None:
    response = post(logged, payload | fields)

    assert response.status_code == 422
    assert response.json()['detail'][0]['loc'] == ['body', field]


def test_unknown_and_foreign_payment_methods_have_the_same_error(logged: Client, payload: dict[str, object]) -> None:
    other = User.objects.create_user('beto@example.com')
    method = PaymentMethod.objects.create(owner=other, kind='account', name='Cuenta')
    foreign = post(logged, payload | {'deposit_to_id': str(method.id)})
    unknown = post(logged, payload | {'deposit_to_id': str(uuid.uuid4())})

    assert foreign.status_code == unknown.status_code == 422
    assert foreign.json() == unknown.json()
    assert foreign.json()['detail'][0]['loc'] == ['body', 'deposit_to_id']


def test_credit_cards_cannot_receive_income(logged: Client, ana: User, payload: dict[str, object]) -> None:
    card = PaymentMethod.objects.create(owner=ana, kind='credit_card', name='Tarjeta')
    response = post(logged, payload | {'deposit_to_id': str(card.id)})

    assert response.status_code == 422
    assert response.json()['detail'][0]['loc'] == ['body', 'deposit_to_id']


def test_creating_an_income_clears_no_income(logged: Client, ana: User, payload: dict[str, object]) -> None:
    profile = TaxProfile.objects.create(owner=ana, no_income=True)

    assert post(logged, payload | {'amount_cents': 1200}).status_code == 201
    profile.refresh_from_db()
    assert not profile.no_income


def test_cannot_delete_a_method_used_by_an_income(logged: Client, ana: User, payload: dict[str, object]) -> None:
    account = PaymentMethod.objects.create(owner=ana, kind='account', name='Cuenta')
    assert post(logged, payload | {'deposit_to_id': str(account.id)}).status_code == 201

    response = logged.delete(f'/api/personal/payment-methods/{account.id}')

    assert response.status_code == 409
    assert response.json() == {'detail': 'Lo usa 1 ingreso.'}


def test_deleting_the_user_deletes_income_profile_and_method(ana: User, income: IncomeSource) -> None:
    account = PaymentMethod.objects.create(owner=ana, kind='account', name='Cuenta')
    income.deposit_to = account
    income.save()
    TaxProfile.objects.create(owner=ana)

    ana.delete()

    assert not IncomeSource.objects.exists()
    assert not TaxProfile.objects.exists()
    assert not PaymentMethod.objects.exists()


def test_openapi_keeps_fixed_income_and_expense_schemas_distinct(client: Client) -> None:
    response = client.get('/api/openapi.json')

    assert response.status_code == 200
    schema = response.json()
    for route, component in ((URL, 'FixedIncomeIn'), ('/api/personal/recurring-expenses', 'FixedIn')):
        operation = schema['paths'][route]['post']
        body = operation['requestBody']['content']['application/json']['schema']
        assert body['discriminator']['mapping']['fixed'] == f'#/components/schemas/{component}'

    components = schema['components']['schemas']
    assert 'category_id' in components['FixedIn']['properties']
    frequency = components['FixedIncomeIn']['properties']['frequency']
    assert {'const': 'irregular', 'type': 'string'} in frequency['anyOf']
