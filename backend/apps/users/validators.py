import re

import phonenumbers
from django.core.exceptions import ValidationError

from .models import User, phone_validator

# Las mismas reglas que el formulario de registro del frontend, que solo adelanta los errores.
PASSWORD_PATTERN = re.compile(r'(?=.*[A-Z])(?=.*[0-9])')
PASSWORD_RULE = 'La contraseña tiene que tener una mayúscula y un número.'

# En Argentina un celular en formato internacional lleva un 9 después del +54.
MISSING_MOBILE_PREFIX = re.compile(r'^\+54(?!9)(\d{10})$')
# Las características argentinas empiezan con 11, 2 o 3.
MISSING_AREA_CODE = re.compile(r'^\+549(?!11|2|3)')


class UppercaseAndNumberValidator:
    def validate(self, password: str, user: User | None = None) -> None:
        if not PASSWORD_PATTERN.match(password):
            raise ValidationError(PASSWORD_RULE, code='password_no_uppercase_or_number')

    def get_help_text(self) -> str:
        return PASSWORD_RULE


def normalize_mobile_number(phone: str) -> str:
    phone = MISSING_MOBILE_PREFIX.sub(r'+549\1', phone.replace(' ', '').replace('-', ''))
    phone_validator(phone)
    try:
        number = phonenumbers.parse(phone)
    except phonenumbers.NumberParseException as error:
        raise ValidationError('Revisá el número de teléfono.') from error
    if not phonenumbers.is_valid_number(number):
        raise ValidationError('Revisá el número de teléfono.')
    if MISSING_AREA_CODE.match(phone):
        raise ValidationError('Incluí la característica, por ejemplo 11 o 381.')
    return phone
