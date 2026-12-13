import uuid
from datetime import datetime

from django.conf import settings
from django.core.validators import RegexValidator
from django.db import models
from django.utils import timezone

DEFAULT_COLOR = '#3DDC84'
NAME_MAX_LENGTH = 80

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


class Household(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField('nombre', max_length=NAME_MAX_LENGTH)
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
            # Un pendiente todavía no es nadie: no puede entrar como Dueño.
            models.CheckConstraint(
                condition=~models.Q(status='pending', role='owner'),
                name='pending_member_is_not_owner',
            ),
        ]

    def __str__(self) -> str:
        return f'{self.user} en {self.household}'


class HouseholdInvite(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    household = models.ForeignKey(Household, on_delete=models.CASCADE, related_name='invites')
    role = models.CharField('rol', max_length=10, choices=Role)
    # Solo se guarda el hash: el token se devuelve una vez, al crear la invitación.
    token_hash = models.CharField(max_length=64, unique=True, editable=False)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='+'
    )
    used_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='+'
    )
    created_at = models.DateTimeField('creada', default=timezone.now)
    expires_at = models.DateTimeField('vence')
    used_at = models.DateTimeField('usada', null=True, blank=True)

    class Meta:
        verbose_name = 'invitación'
        verbose_name_plural = 'invitaciones'
        constraints = [
            models.CheckConstraint(condition=~models.Q(role='owner'), name='invite_role_is_not_owner'),
        ]

    def __str__(self) -> str:
        return f'Invitación a {self.household}'

    def is_expired(self, at: datetime | None = None) -> bool:
        return (at or timezone.now()) >= self.expires_at
