import { SpaceMenu } from "@/app/layouts/space-menu"

function MobileTopBar() {
  return (
    <header className="border-b pt-[env(safe-area-inset-top)]">
      <div className="flex h-14 items-center px-4">
        <SpaceMenu variant="bar" />
      </div>
    </header>
  )
}

export { MobileTopBar }
