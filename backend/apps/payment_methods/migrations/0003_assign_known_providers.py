import re
import unicodedata

from django.db import migrations

# Nombre normalizado (sin tildes, espacios ni signos) -> (proveedor, nombre de la lista).
# Reconoce los medios cargados antes de que existiera la lista.
WALLETS = {
    'mercadopago': ('mercado_pago', 'Mercado Pago'),
    'uala': ('uala', 'Ualá'),
    'naranjax': ('naranja_x', 'Naranja X'),
    'personalpay': ('personal_pay', 'Personal Pay'),
    'cuentadni': ('cuenta_dni', 'Cuenta DNI'),
    'modo': ('modo', 'MODO'),
    'brubank': ('brubank', 'Brubank'),
    'claropay': ('claro_pay', 'Claro Pay'),
    'prex': ('prex', 'Prex'),
    'arq': ('arq', 'ARQ (DolarApp)'),
    'dolarapp': ('arq', 'ARQ (DolarApp)'),
    'arqdolarapp': ('arq', 'ARQ (DolarApp)'),
    'lemon': ('lemon', 'Lemon'),
    'lemoncash': ('lemon', 'Lemon'),
    'belo': ('belo', 'Belo'),
    'ripio': ('ripio', 'Ripio'),
    'buenbit': ('buenbit', 'Buenbit'),
    'binance': ('binance', 'Binance'),
    'letsbit': ('letsbit', 'Letsbit'),
    'astropay': ('astropay', 'AstroPay'),
    'paypal': ('paypal', 'PayPal'),
    'wise': ('wise', 'Wise'),
    'payoneer': ('payoneer', 'Payoneer'),
}
CARDS = {
    'visa': ('visa', 'Visa'),
    'mastercard': ('mastercard', 'Mastercard'),
    'master': ('mastercard', 'Mastercard'),
    'americanexpress': ('american_express', 'American Express'),
    'amex': ('american_express', 'American Express'),
    'naranja': ('naranja', 'Naranja'),
    'tarjetanaranja': ('naranja', 'Naranja'),
    'cabal': ('cabal', 'Cabal'),
    'dinersclub': ('diners_club', 'Diners Club'),
    'diners': ('diners_club', 'Diners Club'),
    'maestro': ('maestro', 'Maestro'),
}
KNOWN = {'wallet': WALLETS, 'credit_card': CARDS}


def normalize(name: str) -> str:
    plain = unicodedata.normalize('NFD', name).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]', '', plain.lower())


def assign_known_providers(apps, schema_editor):
    PaymentMethod = apps.get_model('payment_methods', 'PaymentMethod')
    for method in PaymentMethod.objects.filter(provider='', kind__in=KNOWN):
        match = KNOWN[method.kind].get(normalize(method.name))
        if match:
            method.provider, method.name = match
            method.save(update_fields=['provider', 'name'])


class Migration(migrations.Migration):
    dependencies = [('payment_methods', '0002_provider')]

    operations = [migrations.RunPython(assign_known_providers, migrations.RunPython.noop)]
