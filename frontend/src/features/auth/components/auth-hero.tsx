import { Logo } from "@/features/auth/components/logo"

function AuthHero() {
  return (
    <aside className="dark sticky top-0 hidden h-dvh overflow-hidden bg-accent text-foreground lg:block">
      <span
        aria-hidden="true"
        className="absolute -right-30 -bottom-30 size-105 rounded-full border-48 border-primary/8"
      />
      <div className="relative mx-auto flex h-full max-w-2xl flex-col gap-8 p-12 xl:p-16">
        <Logo className="self-start" />

        <div className="my-auto max-w-120">
          {/* No usa Title: es el titular de portada y va más grande que un título de pantalla */}
          <h1 className="text-[32px] leading-tight font-bold tracking-tight text-balance xl:text-[44px]">
            Tu dinero y el de tu hogar, en orden.
          </h1>
          <p className="mt-4 text-base text-pretty text-accent-foreground xl:text-[17px]">
            Anotá tus gastos e ingresos del día a día y organizate mejor, por tu cuenta o con las personas con las que vivís.
          </p>
        </div>
      </div>
    </aside>
  )
}

export { AuthHero }
