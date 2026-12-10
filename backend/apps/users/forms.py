from django import forms

from .models import User
from .validators import normalize_mobile_number


class SignupForm(forms.Form):
    first_name = forms.CharField(max_length=150)
    last_name = forms.CharField(max_length=150)

    phone = forms.CharField(max_length=30, required=False)

    def clean_phone(self) -> str:
        phone = self.cleaned_data['phone']
        return normalize_mobile_number(phone) if phone else ''

    def signup(self, request, user: User) -> None:
        user.first_name = self.cleaned_data['first_name']
        user.last_name = self.cleaned_data['last_name']
        user.phone = self.cleaned_data['phone']
        user.save(update_fields=['first_name', 'last_name', 'phone'])
        