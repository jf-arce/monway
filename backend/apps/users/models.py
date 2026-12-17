import uuid
from typing import ClassVar

from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator
from django.db import models


class UserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('Falta el email')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user
    
    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        return self.create_user(email, password, **extra_fields)
    
# Formato internacional (E.164), el que piden WhatsApp y los SMS.
phone_validator = RegexValidator(
    r'^\+[1-9]\d{7,14}$',
    'Escribí el teléfono con código de país, por ejemplo +5491123456789.',
)


# Usuario que ingresa con email.
class User(AbstractUser):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    username = None  # type: ignore[assignment]
    email = models.EmailField("email", unique=True)
    # Opcional y sin verificar: no sirve para ingresar ni para identificar a nadie.
    phone = models.CharField("teléfono", max_length=16, blank=True, validators=[phone_validator])
    onboarding_finished_at = models.DateTimeField("primeros pasos terminados", null=True, blank=True)
    setup_hidden_at = models.DateTimeField("configuración oculta", null=True, blank=True)

    USERNAME_FIELD = 'email'
    # createsuperuser no pide nada más que email y contraseña.
    REQUIRED_FIELDS = []

    objects: ClassVar[UserManager] = UserManager()
        