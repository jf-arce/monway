import { createBrowserRouter, replace, type RouteObject } from "react-router"
import { AppLayout } from "@/app/layouts/app-layout"
import { AuthLayout } from "@/app/layouts/auth-layout"
import { AuthPage } from "@/app/pages/auth"
import { ExpensesPage } from "@/app/pages/expenses"
import { HomePage } from "@/app/pages/home"
import { IncomePage } from "@/app/pages/income"
import { MorePage } from "@/app/pages/more"
import { NotFoundPage } from "@/app/pages/not-found"
import { RouteErrorPage } from "@/app/pages/route-error"
import { paths } from "@/config/paths"
import { sessionQuery } from "@/features/auth/api/auth-api"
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

async function requireGuest() {
  // Si el servidor no responde, igual se muestra el formulario
  const user = await getCachedSession().catch(() => null)
  if (user) throw replace(paths.home)
  return null
}

const routes: RouteObject[] = [
  {
    ErrorBoundary: RouteErrorPage,
    HydrateFallback: () => null,
    children: [
      {
        Component: AppLayout,
        loader: requireSession,
        children: [
          { path: paths.home, Component: HomePage },
          { path: paths.expenses, Component: ExpensesPage },
          { path: paths.income, Component: IncomePage },
          { path: paths.more, Component: MorePage },
        ],
      },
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
