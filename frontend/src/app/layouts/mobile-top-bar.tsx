import { AccountMenu } from "@/app/layouts/account-menu"
import { SpaceSwitcher } from "@/app/layouts/space-switcher"
import { Button } from "@/components/ui/button"

function MobileTopBar() {
  return (
    <header className="border-b pt-[env(safe-area-inset-top)]">
      <div className="flex h-14 items-center justify-between gap-4 px-4">
        <SpaceSwitcher />
        <AccountMenu trigger={<Button variant="ghost" size="icon" />} side="bottom" />
      </div>
    </header>
  )
}

export { MobileTopBar }
