import { Plus } from "lucide-react"
import { Link, useLocation } from "react-router"
import { NavMain } from "@/app/layouts/nav-main"
import { useCanAddExpense } from "@/app/layouts/use-can-add-expense"
import { SpaceMenu } from "@/app/layouts/space-menu"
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
import { withNew } from "@/config/paths"

function AppSidebar() {
  const { open } = useSidebar()
  const canAddExpense = useCanAddExpense()
  const { pathname, search } = useLocation()

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center justify-between group-data-[collapsible=icon]:justify-center">
          <Logo className="ml-2 w-28 group-data-[collapsible=icon]:hidden" />
          <SidebarTrigger aria-label={open ? NAV_TEXT.collapse : NAV_TEXT.expand} />
        </div>
      </SidebarHeader>
      <SidebarContent>
        {canAddExpense && (
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip={NAV_TEXT.addExpense}
                  render={<Link to={{ pathname, search: withNew(search, "expense") }} />}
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
            <SpaceMenu variant="sidebar" />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

export { AppSidebar }
