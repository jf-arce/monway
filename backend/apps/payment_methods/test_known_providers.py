from importlib import import_module

import pytest
from django.apps import apps

from apps.users.models import User

from .models import PaymentMethod

migration = import_module('apps.payment_methods.migrations.0003_assign_known_providers')


@pytest.mark.django_db
def test_existing_methods_are_matched_by_name() -> None:
    ana = User.objects.create_user('ana@example.com')
    for kind, name in [
        ('wallet', 'Mercado Pago'),
        ('wallet', 'ARQ (Dolar App)'),
        ('wallet', 'ualá'),
        ('credit_card', 'VISA'),
        ('wallet', 'Mi billetera'),
        ('account', 'Mercado Pago'),
    ]:
        PaymentMethod.objects.create(owner=ana, kind=kind, name=name)

    migration.assign_known_providers(apps, None)

    found = {(m.kind, m.provider, m.name) for m in PaymentMethod.objects.all()}
    assert found == {
        ('wallet', 'mercado_pago', 'Mercado Pago'),
        ('wallet', 'arq', 'ARQ (DolarApp)'),
        ('wallet', 'uala', 'Ualá'),
        ('credit_card', 'visa', 'Visa'),
        ('wallet', '', 'Mi billetera'),
        ('account', '', 'Mercado Pago'),
    }


@pytest.mark.django_db
def test_a_method_that_already_has_a_provider_is_left_alone() -> None:
    ana = User.objects.create_user('ana@example.com')
    PaymentMethod.objects.create(owner=ana, kind='wallet', name='Mi Mercado Pago', provider='mercado_pago')

    migration.assign_known_providers(apps, None)

    assert PaymentMethod.objects.get().name == 'Mi Mercado Pago'


@pytest.mark.django_db
def test_existing_accounts_are_matched_to_their_bank() -> None:
    banks = import_module('apps.payment_methods.migrations.0005_assign_known_banks')
    ana = User.objects.create_user('ana@example.com')
    for kind, name in [('account', 'galicia'), ('account', 'Banco Provincia'), ('account', 'Cuenta sueldo'), ('wallet', 'Galicia')]:
        PaymentMethod.objects.create(owner=ana, kind=kind, name=name)

    banks.assign_known_banks(apps, None)

    found = {(m.kind, m.bank, m.name) for m in PaymentMethod.objects.all()}
    assert found == {
        ('account', 'galicia', 'Galicia'),
        ('account', 'provincia', 'Banco Provincia'),
        ('account', '', 'Cuenta sueldo'),
        ('wallet', '', 'Galicia'),
    }
