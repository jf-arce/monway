import { Outlet } from "react-router"
import { AuthHero } from "@/features/auth/components/auth-hero"
import { Logo } from "@/features/auth/components/logo"

function AuthLayout() {
  return (
    <div className="grid min-h-dvh grid-cols-1 lg:grid-cols-2">
      <AuthHero />
      <main className="flex flex-col items-center px-5 py-8 sm:px-8 lg:py-12">
        <div className="my-auto flex w-full max-w-sm flex-col gap-8">
          <Logo className="self-center lg:hidden" />
          <Outlet />
        </div>
      </main>
    </div>
  )
}

export { AuthLayout }
