import { Outlet } from "react-router"
import { Logo } from "@/components/logo"

// La invitación se abre con o sin sesión, así que no usa el layout de la app
function InviteLayout() {
  return (
    <main className="flex min-h-dvh flex-col items-center px-5 py-8 sm:px-8">
      <div className="my-auto flex w-full max-w-md flex-col gap-8">
        <Logo className="self-center" />
        <Outlet />
      </div>
    </main>
  )
}

export { InviteLayout }
