import { RouterProvider } from "react-router/dom"
import { AppProvider } from "@/app/provider"
import { router } from "@/app/router"

function App() {
  return (
    <AppProvider>
      <RouterProvider router={router} />
    </AppProvider>
  )
}

export { App }
