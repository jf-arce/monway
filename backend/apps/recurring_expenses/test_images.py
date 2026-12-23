from __future__ import annotations

from datetime import date
from io import BytesIO
from pathlib import Path
from typing import TYPE_CHECKING

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client
from PIL import Image

from apps.categories.models import Category
from apps.users.models import User

from .images import MAX_UPLOAD_BYTES
from .models import RecurringExpense

if TYPE_CHECKING:
    from django.conf import LazySettings
    from django.test.client import _MonkeyPatchedWSGIResponse
    from pytest_django.fixtures import DjangoCaptureOnCommitCallbacks

URL = '/api/personal/recurring-expenses'

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def media(settings: LazySettings, tmp_path: Path) -> Path:
    settings.MEDIA_ROOT = tmp_path
    return tmp_path


@pytest.fixture
def ana() -> User:
    return User.objects.create_user('ana@example.com')


@pytest.fixture
def logged(client: Client, ana: User) -> Client:
    client.force_login(ana)
    return client


@pytest.fixture
def expense(ana: User) -> RecurringExpense:
    return RecurringExpense.objects.create(
        owner=ana, name='Luz', category=Category.objects.get(slug='servicios'),
        frequency='monthly', starts_on=date(2026, 1, 31), amount_kind='fixed', amount_cents=1200,
    )


def picture(image_format: str = 'PNG', size: tuple[int, int] = (400, 200), **options: object) -> bytes:
    buffer = BytesIO()
    Image.new('RGB', size, 'red').save(buffer, image_format, **options)
    return buffer.getvalue()


def upload(client: Client, expense: RecurringExpense, content: bytes) -> _MonkeyPatchedWSGIResponse:
    return client.post(f'{URL}/{expense.id}/image', {'image': SimpleUploadedFile('mi foto.png', content)})


def stored(media: Path) -> list[Path]:
    return sorted((media / 'recurring').glob('*'))


@pytest.mark.parametrize('image_format', ['PNG', 'JPEG', 'WEBP'])
def test_stores_a_square_copy_with_a_random_name(
    logged: Client, expense: RecurringExpense, media: Path, image_format: str
) -> None:
    response = upload(logged, expense, picture(image_format))

    assert response.status_code == 200
    [file] = stored(media)
    assert file.suffix == '.webp'
    assert 'foto' not in file.name
    assert response.json()['image_url'] == f'{URL}/{expense.id}/image?v={file.stem}'
    with Image.open(file) as image:
        assert (image.format, image.size) == ('WEBP', (128, 128))


def test_drops_the_metadata(logged: Client, expense: RecurringExpense, media: Path) -> None:
    exif = Image.Exif()
    exif[0x010E] = 'dónde se sacó'
    upload(logged, expense, picture('JPEG', exif=exif))

    with Image.open(stored(media)[0]) as image:
        assert not image.getexif()


@pytest.mark.parametrize(
    'content',
    [
        b'no es una imagen',
        b'<svg xmlns="http://www.w3.org/2000/svg"></svg>',
        picture('GIF'),
        picture('PNG')[:40],
        b'0' * (MAX_UPLOAD_BYTES + 1),
    ],
)
def test_rejects_what_is_not_an_allowed_image(
    logged: Client, expense: RecurringExpense, media: Path, content: bytes
) -> None:
    assert upload(logged, expense, content).status_code == 422
    assert stored(media) == []


def test_only_the_owner_reads_or_changes_it(logged: Client, client: Client, expense: RecurringExpense) -> None:
    upload(logged, expense, picture())
    url = f'{URL}/{expense.id}/image'

    served = logged.get(url)
    assert served.status_code == 200
    assert served['Content-Type'] == 'image/webp'
    assert served['Cache-Control'].startswith('private')

    client.logout()
    assert client.get(url).status_code == 401
    client.force_login(User.objects.create_user('leo@example.com'))
    assert client.get(url).status_code == 404
    assert upload(client, expense, picture()).status_code == 404
    assert client.delete(url).status_code == 404


def test_replacing_removing_and_deleting_the_expense_delete_the_file(
    logged: Client,
    expense: RecurringExpense,
    media: Path,
    django_capture_on_commit_callbacks: DjangoCaptureOnCommitCallbacks,
) -> None:
    upload(logged, expense, picture())
    [first] = stored(media)
    with django_capture_on_commit_callbacks(execute=True):
        upload(logged, expense, picture())
    [second] = stored(media)
    assert second != first

    with django_capture_on_commit_callbacks(execute=True):
        assert logged.delete(f'{URL}/{expense.id}/image').status_code == 204
    assert stored(media) == []
    assert logged.get(URL).json()[0]['image_url'] is None
    assert logged.get(f'{URL}/{expense.id}/image').status_code == 404

    upload(logged, expense, picture())
    with django_capture_on_commit_callbacks(execute=True):
        logged.delete(f'{URL}/{expense.id}')
    assert stored(media) == []


def test_its_payments_show_it_until_they_move_to_a_household(logged: Client, expense: RecurringExpense) -> None:
    url = upload(logged, expense, picture()).json()['image_url']
    due_on = logged.get(URL).json()[0]['next_due_on']
    payment = logged.post(
        f'{URL}/{expense.id}/payments',
        {'due_on': due_on, 'currency': 'ARS', 'amount_cents': 1200, 'spent_on': date.today().isoformat(),
         'category_id': str(expense.category_id)},
        content_type='application/json',
    )
    assert payment.json()['image_url'] == url

    household = logged.post('/api/households', {'name': 'Casa', 'color': '#336699'}, content_type='application/json')
    home = household.json()['id']
    logged.post(
        f'/api/personal/expenses/{payment.json()["id"]}/move', {'household_id': home},
        content_type='application/json',
    )
    moved = logged.get(f'/api/households/{home}/expenses/{payment.json()["id"]}')
    assert moved.json()['image_url'] is None
