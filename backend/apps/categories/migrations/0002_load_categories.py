from django.db import migrations

CATEGORIES = [
    ('vivienda', 'Vivienda', 'house'),
    ('servicios', 'Servicios', 'zap'),
    ('impuestos', 'Impuestos', 'landmark'),
    ('supermercado', 'Supermercado', 'shopping-cart'),
    ('transporte', 'Transporte', 'bus'),
    ('salud', 'Salud', 'heart-pulse'),
    ('educacion', 'Educación', 'graduation-cap'),
    ('mascotas', 'Mascotas', 'paw-print'),
    ('ocio', 'Ocio', 'ticket'),
    ('seguros', 'Seguros', 'shield-check'),
    ('suscripciones', 'Suscripciones', 'repeat'),
    # Otros va al final de la lista, después de las dos últimas que se sumaron.
    ('otros', 'Otros', 'ellipsis'),
]


def load_categories(apps, schema_editor):
    Category = apps.get_model('categories', 'Category')
    for position, (slug, name, icon) in enumerate(CATEGORIES, start=1):
        Category.objects.update_or_create(
            slug=slug, defaults={'name': name, 'icon': icon, 'position': position}
        )


class Migration(migrations.Migration):
    dependencies = [('categories', '0001_initial')]

    operations = [migrations.RunPython(load_categories, migrations.RunPython.noop)]
