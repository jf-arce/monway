from ninja import NinjaAPI
from ninja.operation import Operation

from apps.categories.api import router as categories_router
from apps.expenses.api import router as expenses_router
from apps.expenses.move_api import router as move_expense_router
from apps.expenses.payments_api import router as recurring_payments_router
from apps.fx_rates.api import router as fx_rates_router
from apps.households.api import household_router, households_router, space_router
from apps.households.invite_links import router as invite_links_router
from apps.households.permissions import HouseholdAuth, PersonalAuth
from apps.income.api import router as income_sources_router
from apps.income.tax_profile_api import router as tax_profile_router
from apps.payment_methods.api import router as payment_methods_router
from apps.recurring_expenses.api import router as recurring_expenses_router
from apps.users.api import router as users_router


class MonwayAPI(NinjaAPI):
    # Un mismo router montado en los dos espacios repetiría los operationId, que son las claves de schema.d.ts.
    def get_openapi_operation_id(self, operation: Operation) -> str:
        operation_id = super().get_openapi_operation_id(operation)
        if any(isinstance(auth, HouseholdAuth) for auth in operation.auth_callbacks):
            return f"household_{operation_id}"
        if any(isinstance(auth, PersonalAuth) for auth in operation.auth_callbacks):
            return f"personal_{operation_id}"
        return operation_id


api = MonwayAPI(title="Monway API")
api.add_router("/users", users_router)
api.add_router("/households", households_router)
api.add_router("/invites", invite_links_router)
api.add_router("/categories", categories_router)
api.add_router("/fx-rates", fx_rates_router)

# Lo que existe en los dos espacios se registra en `space_router` (Personal) y en `household_router` (hogar).
space_router.add_router("/expenses", expenses_router)
household_router.add_router("/expenses", expenses_router)
# Ingresos y medios de pago existen solo en Personal: cuelgan de `space_router` y no de `household_router`.
space_router.add_router("/expenses", move_expense_router)
space_router.add_router("/payment-methods", payment_methods_router)
space_router.add_router("/recurring-expenses", recurring_expenses_router)
space_router.add_router("/recurring-expenses", recurring_payments_router)
space_router.add_router("/income-sources", income_sources_router)
space_router.add_router("/tax-profile", tax_profile_router)
api.add_router("/personal", space_router, auth=PersonalAuth(), url_name_prefix="personal_")
api.add_router(
    "/households/{uuid:household_id}", household_router, auth=HouseholdAuth(), url_name_prefix="household_"
)


@api.get("/health")
def health(request):
    return {"status": "ok"}
