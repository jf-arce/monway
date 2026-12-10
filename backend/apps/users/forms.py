from django import forms

from .models import User, phone_validator


class SignupForm(forms.Form):
    first_name = forms.CharField(max_length=150)
    last_name = forms.CharField(max_length=150)

    phone = forms.CharField(max_length=30, required=False)

    def clean_phone(self) -> str:
        phone = self.cleaned_data['phone'].replace(' ', '').replace('-', '')
        if phone:
            phone_validator(phone)
        return phone

    def signup(self, request, user: User) -> None:
        user.first_name = self.cleaned_data['first_name']
        user.last_name = self.cleaned_data['last_name']
        user.phone = self.cleaned_data['phone']
        user.save(update_fields=['first_name', 'last_name', 'phone'])
        