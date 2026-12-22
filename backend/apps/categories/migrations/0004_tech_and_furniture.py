from django.db import migrations

# Los arreglos de la casa van en Vivienda; esta categoría queda para lo que se compra para la casa.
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
    ('tecnologia', 'Tecnología', 'smartphone'),
    ('muebles', 'Muebles y electrodomésticos', 'sofa'),
    ('regalos', 'Regalos', 'gift'),
    ('otros', 'Otros', 'ellipsis'),
]


def revise_categories(apps, schema_editor):
    Category = apps.get_model('categories', 'Category')
    Category.objects.filter(slug='arreglos').update(slug='muebles')
    for position, (slug, name, icon) in enumerate(CATEGORIES, start=1):
        Category.objects.update_or_create(slug=slug, defaults={'name': name, 'icon': icon, 'position': position})


class Migration(migrations.Migration):
    dependencies = [('categories', '0003_revise_categories')]

    operations = [migrations.RunPython(revise_categories, migrations.RunPython.noop)]
