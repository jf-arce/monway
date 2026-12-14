from django.http import HttpRequest
from ninja import Router, Schema
from ninja.security import django_auth
from pydantic import UUID4

from .models import Category

router = Router(auth=django_auth)


class CategoryOut(Schema):
    id: UUID4
    slug: str
    name: str
    icon: str


@router.get('', response=list[CategoryOut])
def list_categories(request: HttpRequest) -> list[CategoryOut]:
    return [
        CategoryOut(id=c.id, slug=c.slug, name=c.name, icon=c.icon) for c in Category.objects.all()
    ]
