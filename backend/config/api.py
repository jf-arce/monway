from ninja import NinjaAPI

api = NinjaAPI(title="Monway API")


@api.get("/health")
def health(request):
    return {"status": "ok"}
