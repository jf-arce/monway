import { Plus } from "lucide-react"
import { AccountMenu } from "@/app/layouts/account-menu"
import { NavMain } from "@/app/layouts/nav-main"
import { useCanAddExpense } from "@/app/layouts/use-can-add-expense"
import { HOUSEHOLD_BAND_CLASS, householdLine } from "@/app/layouts/space-band"
import { SpaceSwitcher } from "@/app/layouts/space-switcher"
import { useActiveHousehold } from "@/app/layouts/use-active-household"
import { Logo } from "@/components/logo"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar"
import { NAV_TEXT } from "@/config/navigation"
import { cn } from "cn"

function AppSidebar() {
  const { open } = useSidebar()
  const canAddExpense = useCanAddExpense()
  const household = useActiveHousehold()

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader
        className={cn(household && HOUSEHOLD_BAND_CLASS, "group-data-[collapsible=icon]:border-b-0")}
        style={householdLine(household)}
      >
        <div className="flex items-center justify-between group-data-[collapsible=icon]:justify-center">
          <Logo className="ml-2 w-28 group-data-[collapsible=icon]:hidden" />
          <SidebarTrigger aria-label={open ? NAV_TEXT.collapse : NAV_TEXT.expand} />
        </div>
        <SpaceSwitcher className="group-data-[collapsible=icon]:hidden" />
      </SidebarHeader>
      <SidebarContent>
        {canAddExpense && (
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip={NAV_TEXT.addExpense}
                  className="justify-center bg-primary font-medium text-primary-foreground hover:bg-primary/80 hover:text-primary-foreground active:bg-primary/80 active:text-primary-foreground"
                >
                  <Plus />
                  <span>{NAV_TEXT.addExpense}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        )}
        <SidebarGroup>
          <NavMain />
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <AccountMenu trigger={<SidebarMenuButton size="lg" />} side="top" showEmail />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

export { AppSidebar }
