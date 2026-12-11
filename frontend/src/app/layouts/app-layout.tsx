import { useState } from "react"
import { Outlet } from "react-router"
import { AppSidebar } from "@/app/layouts/app-sidebar"
import { BottomNav } from "@/app/layouts/bottom-nav"
import { MobileTopBar } from "@/app/layouts/mobile-top-bar"
import { SIDEBAR_COOKIE_NAME, SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useIsMobile } from "@/hooks/use-mobile"

// El sidebar escribe la cookie, pero no la lee
const wasSidebarOpen = () => !document.cookie.split("; ").includes(`${SIDEBAR_COOKIE_NAME}=false`)

function AppLayout() {
  const isMobile = useIsMobile()
  const [defaultOpen] = useState(wasSidebarOpen)

  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen={defaultOpen} className={isMobile ? "flex-col" : undefined}>
        {isMobile ? <MobileTopBar /> : <AppSidebar />}
        {/* El padding de abajo en celular evita que la barra inferior tape contenido */}
        <SidebarInset className="gap-4 px-5 py-8 max-lg:pb-[calc(6rem+env(safe-area-inset-bottom))]">
          <Outlet />
        </SidebarInset>
        {isMobile && <BottomNav />}
      </SidebarProvider>
      <Toaster position="top-center" />
    </TooltipProvider>
  )
}

export { AppLayout }
