from django.db import migrations

# Seguros se reparte: el del auto va a Auto y el del hogar a Vivienda, así que sobra como categoría.
# Lo que ya estaba cargado pasa a Servicios, que es donde cae un pago periódico contratado.
REMOVED = 'seguros'
MOVED_TO = 'servicios'

CATEGORIES = [
    ('vivienda', 'Vivienda', 'house'),
    ('servicios', 'Servicios', 'zap'),
    ('impuestos', 'Impuestos', 'landmark'),
    ('supermercado', 'Supermercado', 'shopping-cart'),
    ('comida-afuera', 'Comida afuera', 'utensils'),
    ('transporte', 'Transporte', 'bus'),
    ('auto', 'Auto', 'car'),
    ('salud', 'Salud y bienestar', 'heart-pulse'),
    ('educacion', 'Educación', 'graduation-cap'),
    ('mascotas', 'Mascotas', 'paw-print'),
    ('ocio', 'Ocio', 'ticket'),
    ('suscripciones', 'Suscripciones', 'repeat'),
    ('ropa', 'Ropa y calzado', 'shirt'),
    ('arreglos', 'Arreglos y muebles', 'wrench'),
    ('regalos', 'Regalos', 'gift'),
    ('otros', 'Otros', 'ellipsis'),
]


def revise_categories(apps, schema_editor):
    Category = apps.get_model('categories', 'Category')
    Expense = apps.get_model('expenses', 'Expense')
    RecurringExpense = apps.get_model('recurring_expenses', 'RecurringExpense')

    for position, (slug, name, icon) in enumerate(CATEGORIES, start=1):
        Category.objects.update_or_create(slug=slug, defaults={'name': name, 'icon': icon, 'position': position})

    removed = Category.objects.filter(slug=REMOVED).first()
    if removed:
        target = Category.objects.get(slug=MOVED_TO)
        Expense.objects.filter(category=removed).update(category=target)
        RecurringExpense.objects.filter(category=removed).update(category=target)
        removed.delete()


class Migration(migrations.Migration):
    dependencies = [
        ('categories', '0002_load_categories'),
        ('expenses', '0004_recurring_payments'),
        ('recurring_expenses', '0005_recurring_payments'),
    ]

    operations = [migrations.RunPython(revise_categories, migrations.RunPython.noop)]
