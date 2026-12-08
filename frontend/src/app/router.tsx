import { createBrowserRouter, replace, type RouteObject } from "react-router"
import { AuthLayout } from "@/app/layouts/auth-layout"
import { AuthPage } from "@/app/pages/auth"
import { NotFoundPage } from "@/app/pages/not-found"
import { RouteErrorPage } from "@/app/pages/route-error"
import { paths } from "@/config/paths"

const routes: RouteObject[] = [
  {
    ErrorBoundary: RouteErrorPage,
    children: [
      // Hasta que exista Inicio, la raíz lleva al acceso
      { path: paths.home, loader: () => replace(paths.auth.login) },
      {
        Component: AuthLayout,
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
