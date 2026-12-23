import { createBrowserRouter, type LoaderFunctionArgs, redirect, replace, type RouteObject } from "react-router"
import { AppLayout } from "@/app/layouts/app-layout"
import { InviteLayout } from "@/app/layouts/invite-layout"
import { AuthLayout } from "@/app/layouts/auth-layout"
import { OnboardingLayout } from "@/app/layouts/onboarding-layout"
import { OnboardingDonePage } from "@/app/pages/onboarding-done"
import { OnboardingExpensesPage } from "@/app/pages/onboarding-expenses"
import { OnboardingIncomePage } from "@/app/pages/onboarding-income"
import { OnboardingPaymentMethodsPage } from "@/app/pages/onboarding-payment-methods"
import { OnboardingWelcomePage } from "@/app/pages/onboarding-welcome"
import { AuthPage } from "@/app/pages/auth"
import { AllExpensesPage } from "@/app/pages/all-expenses"
import { DailyExpensesPage } from "@/app/pages/daily-expenses"
import { EditDailyExpenseOverlay } from "@/app/pages/edit-daily-expense-overlay"
import { EditRecurringExpenseOverlay } from "@/app/pages/edit-recurring-expense-overlay"
import { ExpensesLayout } from "@/app/pages/expenses-layout"
import { PayRecurringExpenseOverlay } from "@/app/pages/pay-recurring-expense-overlay"
import { RecurringImageOverlay } from "@/app/pages/recurring-image-overlay"
import { RecurringExpensesPage } from "@/app/pages/recurring-expenses"
import { NewRecurringExpenseOverlay } from "@/app/pages/new-recurring-expense-overlay"
import { DeleteOverlay } from "@/app/pages/delete-overlay"
import { EditHouseholdOverlay } from "@/app/pages/edit-household-overlay"
import { HomePage } from "@/app/pages/home"
import { HouseholdPage } from "@/app/pages/household"
import { HouseholdGate, type HouseholdAccess } from "@/app/pages/household-gate"
import { EditIncomeOverlay } from "@/app/pages/edit-income-overlay"
import { IncomePage } from "@/app/pages/income"
import { MonotributoOverlay } from "@/app/pages/monotributo-overlay"
import { NewIncomeOverlay } from "@/app/pages/new-income-overlay"
import { InviteOverlay } from "@/app/pages/invite-overlay"
import { InvitePage } from "@/app/pages/invite"
import { MorePage } from "@/app/pages/more"
import { EditPaymentMethodOverlay } from "@/app/pages/edit-payment-method-overlay"
import { NewPaymentMethodOverlay } from "@/app/pages/new-payment-method-overlay"
import { NotFoundPage } from "@/app/pages/not-found"
import { PaymentMethodsPage } from "@/app/pages/payment-methods"
import { RouteErrorPage } from "@/app/pages/route-error"
import { TransferOverlay } from "@/app/pages/transfer-overlay"
import { PERSONAL, PERSONAL_HOME, RECURRING_EXPENSES_PATH, type Section, householdEditPath, householdSpace, onboardingPath, paths, spacePath, withNew } from "@/config/paths"
import { sessionQuery } from "@/features/auth/api/auth-api"
import { readNext } from "@/features/auth/utils/next-path"
import { spaceQuery } from "@/features/households/api/households"
import { ApiError } from "@/lib/api-client"
import { queryClient } from "@/lib/query-client"

// "static": usa la sesión en caché y solo la pide si no está
function getCachedSession() {
  return queryClient.query({ ...sessionQuery, staleTime: "static" })
}

async function requireSession() {
  const user = await getCachedSession()
  if (!user) throw replace(paths.auth.login)
  return null
}

async function requireGuest({ request }: LoaderFunctionArgs) {
  // Si el servidor no responde, igual se muestra el formulario
  const user = await getCachedSession().catch(() => null)
  if (user) throw replace(readNext(new URL(request.url).searchParams) ?? PERSONAL_HOME)
  return null
}

const toSpaceHome = ({ params }: LoaderFunctionArgs) =>
  redirect(spacePath(params.householdId ? householdSpace(params.householdId) : PERSONAL, "home"))

// Los loaders corren en paralelo, así que este no puede suponer que la sesión ya se validó
async function householdLoader({ params }: LoaderFunctionArgs): Promise<HouseholdAccess> {
  await requireSession()
  try {
    await queryClient.query(spaceQuery(householdSpace(params.householdId ?? "")))
    return { hasAccess: true }
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return { hasAccess: false }
    throw error
  }
}

// Ingresos y medios de pago existen solo en Personal: bajo un hogar llevan a la misma pantalla de Personal
const inPersonal =
  (section: Section) =>
  ({ params }: LoaderFunctionArgs) =>
    redirect([spacePath(PERSONAL, section), params["*"]].filter(Boolean).join("/"))

// Movimientos ahora es Gastos: los enlaces viejos conservan el mes y la edición
const toExpenses = ({ params, request }: LoaderFunctionArgs) => {
  const space = params.householdId ? householdSpace(params.householdId) : PERSONAL
  const path = [spacePath(space, "expenses"), params["*"]].filter(Boolean).join("/")
  return replace(`${path}${new URL(request.url).search}`)
}

// Crear y Editar eran páginas: los enlaces viejos abren el diálogo
const toNewHousehold = () => redirect(`${PERSONAL_HOME}${withNew("", "household")}`)
const toHouseholdEdit = ({ params }: LoaderFunctionArgs) => redirect(householdEditPath(params.householdId ?? ""))

// Un gasto se edita igual desde todas las listas
const dailyExpenseRoutes: RouteObject[] = [
  { path: ":expenseId/edit", Component: EditDailyExpenseOverlay },
]

const routes: RouteObject[] = [
  {
    ErrorBoundary: RouteErrorPage,
    HydrateFallback: () => null,
    children: [
      {
        Component: AppLayout,
        loader: requireSession,
        children: [
          {
            path: paths.personal,
            children: [
              { index: true, loader: toSpaceHome },
              { path: "home", Component: HomePage },
              {
                Component: ExpensesLayout,
                children: [
                  { path: "expenses", Component: AllExpensesPage, children: dailyExpenseRoutes },
                  { path: "expenses/daily", Component: DailyExpensesPage, children: dailyExpenseRoutes },
                  {
                    path: "expenses/recurring",
                    Component: RecurringExpensesPage,
                    children: [
                      { path: "new", element: <NewRecurringExpenseOverlay back={RECURRING_EXPENSES_PATH} /> },
                      { path: ":expenseId", element: <EditRecurringExpenseOverlay base={RECURRING_EXPENSES_PATH} /> },
                      { path: ":expenseId/pay", Component: PayRecurringExpenseOverlay },
                      { path: ":expenseId/image", Component: RecurringImageOverlay },
                    ],
                  },
                ],
              },
              { path: "transactions/*", loader: toExpenses },
              {
                path: "income",
                Component: IncomePage,
                children: [
                  { path: "new", Component: NewIncomeOverlay },
                  { path: "monotributo", Component: MonotributoOverlay },
                  { path: ":incomeId", Component: EditIncomeOverlay },
                ],
              },
              { path: "more", Component: MorePage },
              {
                path: "payment-methods",
                Component: PaymentMethodsPage,
                children: [
                  { path: "new", Component: NewPaymentMethodOverlay },
                  { path: ":methodId", Component: EditPaymentMethodOverlay },
                ],
              },
            ],
          },
          { path: paths.newHousehold, loader: toNewHousehold },
          {
            path: paths.household,
            loader: householdLoader,
            Component: HouseholdGate,
            children: [
              { index: true, loader: toSpaceHome },
              { path: "home", Component: HomePage },
              {
                Component: ExpensesLayout,
                children: [{ path: "expenses", Component: AllExpensesPage, children: dailyExpenseRoutes }],
              },
              { path: "transactions/*", loader: toExpenses },
              { path: "income/*", loader: inPersonal("income") },
              { path: "payment-methods/*", loader: inPersonal("payment-methods") },
              { path: "more", Component: MorePage },
              { path: "members", Component: HouseholdPage, children: [
                  { path: "invite", Component: InviteOverlay },
                  { path: "transfer", Component: TransferOverlay },
                  { path: "delete", Component: DeleteOverlay },
                  { path: "edit", Component: EditHouseholdOverlay },
                ],
              },
              { path: "edit", loader: toHouseholdEdit },
            ],
          },
        ],
      },
      { index: true, loader: toSpaceHome },
      {
        path: paths.onboarding,
        Component: OnboardingLayout,
        loader: requireSession,
        children: [
          { index: true, Component: OnboardingWelcomePage },
          { path: "done", Component: OnboardingDonePage },
          {
            path: "payment-methods",
            Component: OnboardingPaymentMethodsPage,
            children: [
              { path: "new", element: <NewPaymentMethodOverlay base={onboardingPath("payment-methods")} /> },
              { path: ":methodId", element: <EditPaymentMethodOverlay base={onboardingPath("payment-methods")} /> },
            ],
          },
          {
            path: "expenses",
            Component: OnboardingExpensesPage,
            children: [
              { path: "new", element: <NewRecurringExpenseOverlay back={onboardingPath("expenses")} /> },
              { path: ":expenseId", element: <EditRecurringExpenseOverlay base={onboardingPath("expenses")} /> },
            ],
          },
          {
            path: "income",
            Component: OnboardingIncomePage,
            children: [
              { path: "new", element: <NewIncomeOverlay base={onboardingPath("income")} /> },
              { path: "monotributo", element: <MonotributoOverlay base={onboardingPath("income")} /> },
              { path: ":incomeId", element: <EditIncomeOverlay base={onboardingPath("income")} /> },
            ],
          },
        ],
      },
      { Component: InviteLayout, children: [{ path: paths.invite, Component: InvitePage }] },
      {
        Component: AuthLayout,
        loader: requireGuest,
        children: [
          { path: paths.auth.login, Component: AuthPage },
          { path: paths.auth.register, Component: AuthPage },
        ],
      },
      { path: "*", Component: NotFoundPage },
    ],
  },
]

const router = createBrowserRouter(routes)

export { router, routes }
