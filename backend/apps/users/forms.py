from typing import Any

from django import forms
from django.contrib.auth.password_validation import UserAttributeSimilarityValidator

from .models import User
from .validators import normalize_mobile_number


class SignupForm(forms.Form):
    first_name = forms.CharField(max_length=150)
    last_name = forms.CharField(max_length=150)

    phone = forms.CharField(max_length=30, required=False)

    def clean_phone(self) -> str:
        phone = self.cleaned_data['phone']
        return normalize_mobile_number(phone) if phone else ''

    # El registro headless de allauth valida la contraseña sin usuario, así que
    # la comparación con los datos de la cuenta se hace acá.
    def clean(self) -> dict[str, Any]:
        data = self.cleaned_data
        if password := data.get('password'):
            user = User(
                email=data.get('email', ''),
                first_name=data.get('first_name', ''),
                last_name=data.get('last_name', ''),
            )
            try:
                UserAttributeSimilarityValidator().validate(password, user)
            except forms.ValidationError as error:
                self.add_error('password', error)
        return data

    def signup(self, request, user: User) -> None:
        user.first_name = self.cleaned_data['first_name']
        user.last_name = self.cleaned_data['last_name']
        user.phone = self.cleaned_data['phone']
        user.save(update_fields=['first_name', 'last_name', 'phone'])
        