import re
import unicodedata

from django.db import migrations

# Nombre normalizado -> (banco, nombre de la lista). Reconoce las cuentas cargadas antes de la lista de bancos.
BANKS = {
    'banconacion': ('nacion', 'Banco Nación'),
    'nacion': ('nacion', 'Banco Nación'),
    'bna': ('nacion', 'Banco Nación'),
    'bancoprovincia': ('provincia', 'Banco Provincia'),
    'provincia': ('provincia', 'Banco Provincia'),
    'bancociudad': ('ciudad', 'Banco Ciudad'),
    'ciudad': ('ciudad', 'Banco Ciudad'),
    'galicia': ('galicia', 'Galicia'),
    'bancogalicia': ('galicia', 'Galicia'),
    'santander': ('santander', 'Santander'),
    'bbva': ('bbva', 'BBVA'),
    'macro': ('macro', 'Macro'),
    'bancomacro': ('macro', 'Macro'),
    'icbc': ('icbc', 'ICBC'),
    'hsbc': ('hsbc', 'HSBC'),
    'itau': ('itau', 'Itaú'),
    'supervielle': ('supervielle', 'Supervielle'),
    'patagonia': ('patagonia', 'Banco Patagonia'),
    'bancopatagonia': ('patagonia', 'Banco Patagonia'),
    'credicoop': ('credicoop', 'Credicoop'),
    'comafi': ('comafi', 'Comafi'),
    'hipotecario': ('hipotecario', 'Banco Hipotecario'),
    'bancohipotecario': ('hipotecario', 'Banco Hipotecario'),
}


def normalize(name: str) -> str:
    plain = unicodedata.normalize('NFD', name).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]', '', plain.lower())


def assign_known_banks(apps, schema_editor):
    PaymentMethod = apps.get_model('payment_methods', 'PaymentMethod')
    for method in PaymentMethod.objects.filter(bank='', kind='account'):
        match = BANKS.get(normalize(method.name))
        if match:
            method.bank, method.name = match
            method.save(update_fields=['bank', 'name'])


class Migration(migrations.Migration):
    dependencies = [('payment_methods', '0004_bank')]

    operations = [migrations.RunPython(assign_known_banks, migrations.RunPython.noop)]
