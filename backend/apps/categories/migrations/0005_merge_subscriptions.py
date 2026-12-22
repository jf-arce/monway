from django.db import migrations

# Servicios y Suscripciones se pisaban (cable, celular, streaming), así que quedan en una sola.
CATEGORIES = [
    ('vivienda', 'Vivienda', 'house'),
    ('servicios', 'Servicios y suscripciones', 'zap'),
    ('impuestos', 'Impuestos', 'landmark'),
    ('supermercado', 'Supermercado', 'shopping-cart'),
    ('comida-afuera', 'Comida afuera', 'utensils'),
    ('transporte', 'Transporte', 'bus'),
    ('auto', 'Auto', 'car'),
    ('salud', 'Salud y bienestar', 'heart-pulse'),
    ('educacion', 'Educación', 'graduation-cap'),
    ('mascotas', 'Mascotas', 'paw-print'),
    ('ocio', 'Entretenimiento', 'ticket'),
    ('ropa', 'Ropa y calzado', 'shirt'),
    ('tecnologia', 'Tecnología', 'smartphone'),
    ('muebles', 'Muebles y electrodomésticos', 'sofa'),
    ('regalos', 'Regalos', 'gift'),
    ('otros', 'Otros', 'ellipsis'),
]


def merge_subscriptions(apps, schema_editor):
    Category = apps.get_model('categories', 'Category')
    Expense = apps.get_model('expenses', 'Expense')
    RecurringExpense = apps.get_model('recurring_expenses', 'RecurringExpense')

    for position, (slug, name, icon) in enumerate(CATEGORIES, start=1):
        Category.objects.update_or_create(slug=slug, defaults={'name': name, 'icon': icon, 'position': position})

    removed = Category.objects.filter(slug='suscripciones').first()
    if removed:
        target = Category.objects.get(slug='servicios')
        Expense.objects.filter(category=removed).update(category=target)
        RecurringExpense.objects.filter(category=removed).update(category=target)
        removed.delete()


class Migration(migrations.Migration):
    dependencies = [
        ('categories', '0004_tech_and_furniture'),
        ('expenses', '0004_recurring_payments'),
        ('recurring_expenses', '0005_recurring_payments'),
    ]

    operations = [migrations.RunPython(merge_subscriptions, migrations.RunPython.noop)]
