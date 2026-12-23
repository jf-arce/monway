from django.db import transaction
from django.db.models.signals import post_delete
from django.dispatch import receiver

from .models import RecurringExpense


# Cubre también el borrado en cascada (la cuenta o el hogar) y el del admin.
@receiver(post_delete, sender=RecurringExpense)
def delete_image_file(sender: type[RecurringExpense], instance: RecurringExpense, **kwargs: object) -> None:
    storage, name = instance.image.storage, instance.image.name
    if name:
        transaction.on_commit(lambda: storage.delete(name))
