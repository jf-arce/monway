from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser
from django.db import models

# Definimos un UserManager personalizado para manejar la creación de usuarios y superusuarios.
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
    
# Modelo de usuario personalizado, utilizando el email como identificador único en lugar del nombre de usuario.
class User(AbstractUser):
    username = None  # Eliminamos el campo de nombre de usuario
    email = models.EmailField("email", unique=True) # Definimos el campo de email como único y obligatorio
    
    """
    - Indicamos a Django que el campo de email  
    es el identificador único (PK) para la autenticación.
    - La password tambien es un campo obligatorio, 
    pero Django lo maneja automáticamente a través del 
    método set_password() y no se almacena en texto plano.
    - La propiedad REQUIRED_FIELDS se deja vacía porque 
    no requerimos ningún otro campo obligatorio 
    además del email y la contraseña.
    """
    
    USERNAME_FIELD = 'email' 
    REQUIRED_FIELDS = [] 
    
    """
    Reemplazamos el object manager por defecto de Django 
    por nuestro UserManager personalizado
    """
    objects = UserManager() 
        