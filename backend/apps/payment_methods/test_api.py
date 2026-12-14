import uuid
from datetime import date

import pytest
from django.test import Client

from apps.categories.models import Category
from apps.households.models import Household, HouseholdMember, Role
from apps.income.models import IncomeSource
from apps.recurring_expenses.models import RecurringExpense
from apps.users.models import User

from .models import PaymentMethod, PaymentMethodKind

URL = '/api/personal/payment-methods'


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


@pytest.fixture
def logged(client: Client, ana: User) -> Client:
    client.force_login(ana)
    return client


def post(client: Client, payload: dict[str, object]):
    return client.post(URL, payload, content_type='application/json')


def patch(client: Client, method: PaymentMethod, payload: dict[str, object]):
    return client.patch(f'{URL}/{method.id}', payload, content_type='application/json')


@pytest.mark.django_db
def test_requires_a_session(client: Client) -> None:
    assert client.get(URL).status_code == 401
    assert post(client, {'kind': 'cash'}).status_code == 401


@pytest.mark.django_db
def test_writes_without_csrf_get_403(ana: User) -> None:
    client = Client(enforce_csrf_checks=True)
    client.force_login(ana)
    method = PaymentMethod.objects.create(owner=ana, kind='account', name='Cuenta sueldo')

    assert post(client, {'kind': 'cash'}).status_code == 403
    assert patch(client, method, {'kind': 'account', 'name': 'X'}).status_code == 403
    assert client.delete(f'{URL}/{method.id}').status_code == 403


@pytest.mark.django_db
def test_creates_and_lists_only_my_methods(logged: Client, ana: User) -> None:
    PaymentMethod.objects.create(
        owner=User.objects.create_user('beto@example.com'), kind='account', name='Ajena'
    )

    account = post(logged, {'kind': 'account', 'name': '  Cuenta sueldo ', 'last4': '1234'})
    card = post(logged, {'kind': 'credit_card', 'name': 'Visa', 'closing_day': 25, 'due_day': 5})

    assert account.status_code == 201
    assert account.json()['name'] == 'Cuenta sueldo'
    assert card.status_code == 201
    assert card.json() | {'id': None} == {
        'id': None, 'kind': 'credit_card', 'name': 'Visa', 'provider': '', 'bank': '', 'last4': '', 'closing_day': 25, 'due_day': 5,
    }
    assert [m['name'] for m in logged.get(URL).json()] == ['Cuenta sueldo', 'Visa']


@pytest.mark.django_db
def test_cash_is_created_once(logged: Client, ana: User) -> None:
    first = post(logged, {'kind': 'cash'})
    second = post(logged, {'kind': 'cash'})

    assert (first.status_code, second.status_code) == (201, 200)
    assert first.json()['id'] == second.json()['id']
    assert ana.payment_methods.count() == 1


@pytest.mark.django_db
@pytest.mark.parametrize('payload', [
    {'kind': 'account', 'name': 'Cuenta', 'closing_day': 5},
    {'kind': 'cash', 'name': 'Billetera'},
    {'kind': 'cash', 'last4': '1234'},
    {'kind': 'credit_card', 'name': 'Visa', 'closing_day': 32},
    {'kind': 'credit_card', 'name': 'Visa', 'due_day': 0},
    {'kind': 'account', 'name': 'Cuenta', 'last4': '12'},
    {'kind': 'account', 'name': ''},
    {'kind': 'account', 'name': 'x' * 41},
    {'kind': 'bank', 'name': 'Cuenta'},
])
def test_rejects_invalid_bodies(logged: Client, payload: dict[str, object]) -> None:
    assert post(logged, payload).status_code == 422


@pytest.mark.django_db
def test_a_full_number_is_rejected_and_not_echoed(logged: Client) -> None:
    number = '4111111111111111'

    response = post(logged, {'kind': 'account', 'name': f'Visa {number}'})

    assert response.status_code == 422
    assert number not in response.content.decode()


@pytest.mark.django_db
def test_edits_a_method(logged: Client, ana: User) -> None:
    card = PaymentMethod.objects.create(owner=ana, kind='credit_card', name='Visa', closing_day=25)

    response = patch(logged, card, {'kind': 'credit_card', 'name': 'Visa Gold', 'last4': '9876', 'due_day': 10})

    assert response.status_code == 200
    card.refresh_from_db()
    assert (card.name, card.last4, card.closing_day, card.due_day) == ('Visa Gold', '9876', None, 10)


@pytest.mark.django_db
def test_the_kind_cannot_change(logged: Client, ana: User) -> None:
    account = PaymentMethod.objects.create(owner=ana, kind='account', name='Cuenta')

    assert patch(logged, account, {'kind': 'wallet', 'name': 'Cuenta'}).status_code == 409
    account.refresh_from_db()
    assert account.kind == PaymentMethodKind.ACCOUNT


@pytest.mark.django_db
def test_deletes_a_method(logged: Client, ana: User) -> None:
    account = PaymentMethod.objects.create(owner=ana, kind='account', name='Cuenta')

    assert logged.delete(f'{URL}/{account.id}').status_code == 204
    assert not PaymentMethod.objects.exists()


@pytest.mark.django_db
def test_someone_elses_or_unknown_id_is_404(logged: Client) -> None:
    other = PaymentMethod.objects.create(
        owner=User.objects.create_user('beto@example.com'), kind='account', name='Ajena'
    )

    for method_id in (other.id, uuid.uuid4()):
        assert logged.patch(
            f'{URL}/{method_id}', {'kind': 'account', 'name': 'X'}, content_type='application/json'
        ).status_code == 404
        assert logged.delete(f'{URL}/{method_id}').status_code == 404
    assert PaymentMethod.objects.filter(id=other.id, name='Ajena').exists()


@pytest.mark.django_db
def test_there_is_no_route_under_a_household(logged: Client, ana: User) -> None:
    casa = Household.objects.create(name='Casa')
    HouseholdMember.objects.create(household=casa, user=ana, role=Role.OWNER)

    assert logged.get(f'/api/households/{casa.id}/payment-methods').status_code == 404


@pytest.mark.django_db
def test_deleting_the_user_deletes_the_methods(ana: User) -> None:
    PaymentMethod.objects.create(owner=ana, kind='account', name='Cuenta')

    ana.delete()

    assert not PaymentMethod.objects.exists()


@pytest.mark.django_db
def test_a_wallet_and_a_card_can_pick_their_provider(logged: Client) -> None:
    wallet = post(logged, {'kind': 'wallet', 'name': 'Mercado Pago', 'provider': 'mercado_pago'})
    card = post(logged, {'kind': 'credit_card', 'name': 'Visa', 'provider': 'visa'})
    other = post(logged, {'kind': 'wallet', 'name': 'Mi billetera'})

    assert wallet.json()['provider'] == 'mercado_pago'
    assert card.json()['provider'] == 'visa'
    assert other.json()['provider'] == ''


@pytest.mark.django_db
@pytest.mark.parametrize('payload', [
    {'kind': 'wallet', 'name': 'Visa', 'provider': 'visa'},
    {'kind': 'credit_card', 'name': 'Mercado Pago', 'provider': 'mercado_pago'},
    {'kind': 'wallet', 'name': 'X', 'provider': 'inexistente'},
    {'kind': 'account', 'name': 'Cuenta', 'provider': 'mercado_pago'},
    {'kind': 'cash', 'provider': 'visa'},
])
def test_the_provider_must_belong_to_the_kind(logged: Client, payload: dict[str, object]) -> None:
    assert post(logged, payload).status_code == 422


@pytest.mark.django_db
def test_editing_can_change_or_clear_the_provider(logged: Client, ana: User) -> None:
    wallet = PaymentMethod.objects.create(owner=ana, kind='wallet', name='Ualá', provider='uala')

    changed = patch(logged, wallet, {'kind': 'wallet', 'name': 'Lemon', 'provider': 'lemon'})
    cleared = patch(logged, wallet, {'kind': 'wallet', 'name': 'Otra'})

    assert changed.json()['provider'] == 'lemon'
    assert cleared.json()['provider'] == ''


@pytest.mark.django_db
def test_accounts_and_cards_can_pick_a_bank(logged: Client) -> None:
    account = post(logged, {'kind': 'account', 'name': 'Galicia', 'bank': 'galicia'})
    card = post(logged, {'kind': 'credit_card', 'name': 'Visa Provincia', 'provider': 'visa', 'bank': 'provincia'})

    assert account.json()['bank'] == 'galicia'
    assert (card.json()['provider'], card.json()['bank']) == ('visa', 'provincia')


@pytest.mark.django_db
@pytest.mark.parametrize('payload', [
    {'kind': 'wallet', 'name': 'MP', 'bank': 'galicia'},
    {'kind': 'cash', 'bank': 'galicia'},
    {'kind': 'account', 'name': 'Cuenta', 'bank': 'inexistente'},
])
def test_the_bank_only_applies_to_accounts_and_cards(logged: Client, payload: dict[str, object]) -> None:
    assert post(logged, payload).status_code == 422


@pytest.mark.django_db
@pytest.mark.parametrize(('expenses', 'incomes', 'message'), [
    (1, 0, 'Lo usa 1 gasto.'),
    (2, 0, 'Lo usan 2 gastos.'),
    (0, 1, 'Lo usa 1 ingreso.'),
    (0, 2, 'Lo usan 2 ingresos.'),
    (2, 1, 'Lo usan 2 gastos y 1 ingreso.'),
])
def test_a_method_in_use_cannot_be_deleted(
    logged: Client, ana: User, expenses: int, incomes: int, message: str
) -> None:
    account = PaymentMethod.objects.create(owner=ana, kind='account', name='Cuenta')
    category = Category.objects.get(slug='servicios')
    for index in range(expenses):
        RecurringExpense.objects.create(
            owner=ana, category=category, name=f'Servicio {index + 1}', frequency='monthly',
            starts_on=date(2026, 1, 31), amount_kind='variable', payment_method=account,
        )

    IncomeSource.objects.bulk_create([
        IncomeSource(owner=ana, kind='other', frequency='irregular', amount_kind='varies', deposit_to=account)
        for _ in range(incomes)
    ])

    response = logged.delete(f'{URL}/{account.id}')

    assert response.status_code == 409
    assert response.json() == {'detail': message}
    assert PaymentMethod.objects.filter(id=account.id).exists()
    assert RecurringExpense.objects.filter(payment_method=account).count() == expenses
    assert IncomeSource.objects.filter(deposit_to=account).count() == incomes
