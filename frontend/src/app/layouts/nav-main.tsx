import { Link } from "react-router"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar"
import { NAV_TEXT, type NavItem } from "@/config/navigation"
import { useNavItems } from "@/hooks/use-nav-items"

function NavMainItem({ path, label, icon: Icon, isActive }: NavItem) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        render={<Link to={path} aria-current={isActive ? "page" : undefined} />}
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
  const items = useNavItems("sidebar")

  return (
    <nav aria-label={NAV_TEXT.main}>
      <SidebarMenu className="gap-1">
        {items.map((item) => (
          <NavMainItem key={item.path} {...item} />
        ))}
      </SidebarMenu>
    </nav>
  )
}

export { NavMain }
