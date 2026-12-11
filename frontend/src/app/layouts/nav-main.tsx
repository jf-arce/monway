import { NavLink, useMatch } from "react-router"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar"
import { NAV_ITEMS, NAV_TEXT, type NavItem } from "@/config/navigation"
import { paths } from "@/config/paths"

function NavMainItem({ path, label, icon: Icon }: NavItem) {
  // Inicio ("/") solo coincide exacto; las demás también con sus subrutas
  const isActive = useMatch({ path, end: path === paths.home }) !== null

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        render={<NavLink to={path} />}
        isActive={isActive}
        tooltip={label}
        className="data-active:font-semibold"
      >
        <Icon />
        <span>{label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

function NavMain() {
  return (
    <nav aria-label={NAV_TEXT.main}>
      <SidebarMenu className="gap-1">
        {NAV_ITEMS.map((item) => (
          <NavMainItem key={item.path} {...item} />
        ))}
      </SidebarMenu>
    </nav>
  )
}

export { NavMain }
