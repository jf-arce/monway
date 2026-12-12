import uuid

from django.conf import settings
from django.core.validators import RegexValidator
from django.db import models
from django.utils import timezone

DEFAULT_COLOR = '#3DDC84'

color_validator = RegexValidator(
    r'^#[0-9A-Fa-f]{6}$',
    'Escribí el color como #RRGGBB, por ejemplo #3DDC84.',
)


class Role(models.TextChoices):
    OWNER = 'owner', 'Dueño'
    ADMIN = 'admin', 'Administrador'
    MEMBER = 'member', 'Miembro'
    VIEWER = 'viewer', 'Solo lectura'


class MemberStatus(models.TextChoices):
    PENDING = 'pending', 'Pendiente'
    ACTIVE = 'active', 'Activo'


# Las claves son nombres de íconos de lucide, que el frontend traduce a componentes.
class HouseholdIcon(models.TextChoices):
    HOUSE = 'house', 'Casa'
    BUILDING = 'building-2', 'Edificio'
    USERS = 'users', 'Personas'
    HEART = 'heart', 'Corazón'
    TREE = 'tree-pine', 'Árbol'
    KEY = 'key-round', 'Llave'
    TENT = 'tent', 'Carpa'
    SPROUT = 'sprout', 'Brote'


class Household(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField('nombre', max_length=80)
    icon = models.CharField('ícono', max_length=20, choices=HouseholdIcon, default=HouseholdIcon.HOUSE)
    color = models.CharField(
        'color', max_length=7, default=DEFAULT_COLOR, validators=[color_validator]
    )
    created_at = models.DateTimeField('creado', auto_now_add=True)

    class Meta:
        verbose_name = 'hogar'
        verbose_name_plural = 'hogares'

    def __str__(self) -> str:
        return self.name


class HouseholdMember(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    household = models.ForeignKey(Household, on_delete=models.CASCADE, related_name='members')
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='household_memberships'
    )
    role = models.CharField('rol', max_length=10, choices=Role, default=Role.MEMBER)
    status = models.CharField(
        'estado', max_length=10, choices=MemberStatus, default=MemberStatus.ACTIVE
    )
    joined_at = models.DateTimeField('se unió', default=timezone.now)

    class Meta:
        verbose_name = 'miembro'
        verbose_name_plural = 'miembros'
        constraints = [
            models.UniqueConstraint(fields=['household', 'user'], name='unique_member_per_household'),
            models.UniqueConstraint(
                fields=['household'],
                condition=models.Q(role='owner'),
                name='single_owner_per_household',
            ),
        ]

    def __str__(self) -> str:
        return f'{self.user} en {self.household}'
