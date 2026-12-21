import { useState } from "react"
import { Outlet, useLocation } from "react-router"
import { AppSidebar } from "@/app/layouts/app-sidebar"
import { BottomNav } from "@/app/layouts/bottom-nav"
import { MobileTopBar } from "@/app/layouts/mobile-top-bar"
import { AddExpenseOverlay } from "@/app/pages/add-expense-overlay"
import { NewHouseholdOverlay } from "@/app/pages/new-household-overlay"
import { SIDEBAR_COOKIE_NAME, SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useCanAddExpense } from "@/app/layouts/use-can-add-expense"
import { isNew } from "@/config/paths"
import { useIsMobile } from "@/hooks/use-mobile"

// El sidebar escribe la cookie, pero no la lee
const wasSidebarOpen = () => !document.cookie.split("; ").includes(`${SIDEBAR_COOKIE_NAME}=false`)

// Por encima de la barra inferior (4 rem) y del safe area
const ABOVE_BOTTOM_NAV = { bottom: "calc(5rem + env(safe-area-inset-bottom))" }

function AppLayout() {
  const isMobile = useIsMobile()
  const { search } = useLocation()
  const canAddExpense = useCanAddExpense()
  const toastOffset = isMobile ? ABOVE_BOTTOM_NAV : undefined
  const [defaultOpen] = useState(wasSidebarOpen)

  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen={defaultOpen} className={isMobile ? "flex-col" : undefined}>
        {isMobile ? <MobileTopBar /> : <AppSidebar />}
        {/* El padding de abajo en celular evita que la barra inferior tape contenido */}
        <SidebarInset className="px-5 py-8 max-lg:pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-8 lg:px-10">
          {/* Se mide el ancho del contenido y no el de la ventana, porque el sidebar se contrae */}
          <div className="@container mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </SidebarInset>
        {isMobile && <BottomNav />}
      </SidebarProvider>
      {isNew(search, "household") && <NewHouseholdOverlay />}
      {canAddExpense && isNew(search, "expense") && <AddExpenseOverlay />}
      {/* Sonner usa `mobileOffset` hasta 600 px, pero la barra inferior llega hasta 1024 px: van los dos */}
      <Toaster richColors position="bottom-right" offset={toastOffset} mobileOffset={toastOffset} />
    </TooltipProvider>
  )
}

export { AppLayout }
