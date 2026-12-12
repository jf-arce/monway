import { AccountMenu } from "@/app/layouts/account-menu"
import { HOUSEHOLD_BAND_CLASS, householdLine } from "@/app/layouts/space-band"
import { SpaceSwitcher } from "@/app/layouts/space-switcher"
import { useActiveHousehold } from "@/app/layouts/use-active-household"
import { Button } from "@/components/ui/button"
import { cn } from "cn"

function MobileTopBar() {
  const household = useActiveHousehold()

  return (
    <header
      className={cn("border-b pt-[env(safe-area-inset-top)]", household && HOUSEHOLD_BAND_CLASS)}
      style={householdLine(household)}
    >
      <div className="flex h-14 items-center justify-between gap-4 px-4">
        <SpaceSwitcher />
        <AccountMenu trigger={<Button variant="ghost" size="icon" />} side="bottom" />
      </div>
    </header>
  )
}

export { MobileTopBar }
