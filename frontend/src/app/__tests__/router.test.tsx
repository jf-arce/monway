import { QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import { createMemoryRouter } from "react-router"
import { RouterProvider } from "react-router/dom"
import { expect, test } from "vitest"
import { routes } from "@/app/router"
import { queryClient } from "@/lib/query-client"

function renderAt(path: string) {
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />
    </QueryClientProvider>,
  )
}

test.each([
  ["/", "Hola de nuevo"],
  ["/auth/login", "Hola de nuevo"],
  ["/auth/register", "Creá tu cuenta"],
])("%s muestra el acceso", async (path, heading) => {
  renderAt(path)

  expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument()
})

test("una ruta inexistente muestra la página no encontrada", async () => {
  renderAt("/no-existe")

  expect(await screen.findByRole("heading", { name: "No encontramos esa página" })).toBeInTheDocument()
})
