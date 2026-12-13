from collections.abc import Iterator

import pytest
from django.apps.registry import Apps
from django.db import connection, models
from django.http import HttpRequest
from django.test import Client, override_settings
from django.urls import path
from ninja import NinjaAPI, Router
from ninja.errors import HttpError

from apps.users.models import User

from .models import Household, HouseholdMember, Role
from .permissions import (
    HouseholdAuth,
    PersonalAuth,
    Space,
    require_role,
    scoped_queryset,
    space_of,
)

ROLES = [Role.VIEWER, Role.MEMBER, Role.ADMIN, Role.OWNER]


class Note(models.Model):
    owner = models.ForeignKey(User, on_delete=models.CASCADE)
    household = models.ForeignKey(Household, null=True, on_delete=models.CASCADE)

    class Meta:
        app_label = 'households'
        # La tabla temporal solo existe en las pruebas que usan note_table.
        apps = Apps()


class PersonalNote(models.Model):
    owner = models.ForeignKey(User, on_delete=models.CASCADE)

    class Meta:
        app_label = 'households'
        apps = Apps()


@pytest.fixture
def note_table(transactional_db: None) -> Iterator[None]:
    with connection.schema_editor() as editor:
        editor.create_model(Note)
        editor.create_model(PersonalNote)
    yield
    with connection.schema_editor() as editor:
        editor.delete_model(PersonalNote)
        editor.delete_model(Note)


@pytest.mark.parametrize('role', ROLES)
@pytest.mark.parametrize('min_role', ROLES)
def test_require_role_compares_the_role_with_the_minimum(role: Role, min_role: Role) -> None:
    space = Space(user=User(), household=Household(), role=role)

    if ROLES.index(role) >= ROLES.index(min_role):
        require_role(space, min_role)
    else:
        with pytest.raises(HttpError) as error:
            require_role(space, min_role)
        assert error.value.status_code == 403


def test_require_role_always_passes_in_personal() -> None:
    require_role(Space(user=User()), Role.OWNER)


def test_scoped_queryset_isolates_personal_and_household(note_table: None) -> None:
    ana = User.objects.create_user('ana@example.com')
    beto = User.objects.create_user('beto@example.com')
    casa = Household.objects.create(name='Casa')
    mine = Note.objects.create(owner=ana)
    Note.objects.create(owner=beto)
    shared_by_ana = Note.objects.create(owner=ana, household=casa)
    shared_by_beto = Note.objects.create(owner=beto, household=casa)

    personal = scoped_queryset(Note.objects.all(), Space(user=ana))
    household = scoped_queryset(Note.objects.all(), Space(user=beto, household=casa, role=Role.MEMBER))

    assert list(personal) == [mine]
    assert set(household) == {shared_by_ana, shared_by_beto}


def test_scoped_queryset_of_a_model_without_household_is_only_personal(note_table: None) -> None:
    ana = User.objects.create_user('ana@example.com')
    beto = User.objects.create_user('beto@example.com')
    casa = Household.objects.create(name='Casa')
    mine = PersonalNote.objects.create(owner=ana)
    PersonalNote.objects.create(owner=beto)

    personal = scoped_queryset(PersonalNote.objects.all(), Space(user=ana))
    household = scoped_queryset(PersonalNote.objects.all(), Space(user=ana, household=casa, role=Role.OWNER))

    assert list(personal) == [mine]
    assert list(household) == []


test_api = NinjaAPI(urls_namespace='test_spaces')
test_router = Router()


@test_router.post('/notes')
def create_note(request: HttpRequest) -> dict[str, str]:
    return {'role': str(space_of(request).role)}


test_api.add_router('/personal', test_router, auth=PersonalAuth(), url_name_prefix='personal_')
test_api.add_router(
    '/households/{uuid:household_id}', test_router, auth=HouseholdAuth(), url_name_prefix='household_'
)
urlpatterns = [path('api/', test_api.urls)]


@pytest.mark.django_db
@override_settings(ROOT_URLCONF=__name__)
def test_writes_without_a_csrf_token_get_403() -> None:
    ana = User.objects.create_user('ana@example.com')
    casa = Household.objects.create(name='Casa')
    HouseholdMember.objects.create(household=casa, user=ana, role=Role.OWNER)
    client = Client(enforce_csrf_checks=True)
    client.force_login(ana)

    assert client.post('/api/personal/notes').status_code == 403
    assert client.post(f'/api/households/{casa.id}/notes').status_code == 403
