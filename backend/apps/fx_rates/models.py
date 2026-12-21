import uuid

from django.db import models


class RateSource(models.TextChoices):
    OFICIAL = 'oficial', 'Oficial'
    TARJETA = 'tarjeta', 'Tarjeta'


# Una cotización del dólar por fuente y día. Cada gasto copia la que usó, así que cambiarla no lo modifica.
class FxRate(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    source = models.CharField('fuente', max_length=8, choices=RateSource)
    date = models.DateField('día')
    buy = models.DecimalField('compra', max_digits=12, decimal_places=4)
    sell = models.DecimalField('venta', max_digits=12, decimal_places=4)
    fetched_at = models.DateTimeField('actualizada', auto_now=True)

    class Meta:
        verbose_name = 'cotización'
        verbose_name_plural = 'cotizaciones'
        ordering = ['-date', 'source']
        constraints = [
            models.UniqueConstraint(fields=['source', 'date'], name='fx_rate_unique_per_source_and_date'),
            models.CheckConstraint(condition=models.Q(buy__gt=0, sell__gt=0), name='fx_rate_is_positive'),
        ]

    def __str__(self) -> str:
        return f'{self.source} {self.date}'
