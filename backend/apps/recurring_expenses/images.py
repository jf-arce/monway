import uuid
import warnings
from io import BytesIO
from uuid import UUID

from django.core.files.base import ContentFile
from django.core.files.uploadedfile import UploadedFile
from PIL import Image, ImageOps

MAX_UPLOAD_BYTES = 5 * 1024 * 1024
# Una imagen chica en disco puede ocupar cientos de MB al abrirla.
MAX_PIXELS = 40_000_000
ALLOWED_FORMATS = ('JPEG', 'PNG', 'WEBP')
SIDE = 128


class InvalidImage(Exception):
    pass


def image_path(instance: object, filename: str) -> str:
    """Con nombre al azar: el que trae el archivo puede decir algo de quien lo subió."""
    return f'recurring/{uuid.uuid4().hex}.webp'


def image_url(expense_id: UUID, name: str | None) -> str | None:
    if not name:
        return None
    # La versión cambia con cada imagen, así el navegador puede guardarla para siempre.
    version = name.rsplit('/', 1)[-1].removesuffix('.webp')
    return f'/api/personal/recurring-expenses/{expense_id}/image?v={version}'


def square_thumbnail(upload: UploadedFile) -> ContentFile:
    """La imagen recortada al centro y vuelta a codificar, sin metadatos."""
    if upload.size is None or upload.size > MAX_UPLOAD_BYTES:
        raise InvalidImage('La imagen puede pesar hasta 5 MB.')
    try:
        with warnings.catch_warnings(), Image.open(upload, formats=ALLOWED_FORMATS) as image:
            warnings.simplefilter('ignore', Image.DecompressionBombWarning)
            if image.width * image.height > MAX_PIXELS:
                raise InvalidImage('La imagen es demasiado grande.')
            upright = ImageOps.exif_transpose(image)
            thumbnail = ImageOps.fit(upright.convert('RGBA'), (SIDE, SIDE), Image.Resampling.LANCZOS)
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError) as error:
        raise InvalidImage('Subí una imagen JPG, PNG o WebP.') from error
    thumbnail.info.clear()
    output = BytesIO()
    thumbnail.save(output, 'WEBP', quality=85)
    return ContentFile(output.getvalue(), name='image.webp')
