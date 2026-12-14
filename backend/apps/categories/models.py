import uuid

from django.db import models


# Las categorías son del sistema: iguales para todos y cargadas por migración.
class Category(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField('identificador', unique=True)
    name = models.CharField('nombre', max_length=40)
    # Nombre del ícono de lucide, en kebab-case.
    icon = models.CharField('ícono', max_length=40)
    position = models.PositiveSmallIntegerField('posición')

    class Meta:
        verbose_name = 'categoría'
        verbose_name_plural = 'categorías'
        ordering = ['position']

    def __str__(self) -> str:
        return self.name
