from ninja import NinjaAPI

from apps.users.api import router as users_router

api = NinjaAPI(title="Monway API")
api.add_router("/users", users_router)


@api.get("/health")
def health(request):
    return {"status": "ok"}
