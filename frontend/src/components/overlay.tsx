import { XIcon } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "cn"

const OVERLAY_TEXT = {
  close: "Cerrar",
}

type OverlayProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  // Se llama al terminar la animación de apertura o de cierre
  onOpenChangeComplete?: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
}

// Hoja inferior en celular y tablet, diálogo centrado desde escritorio (mismo corte que el resto de la app)
function Overlay({ open, onOpenChange, onOpenChangeComplete, title, description, children }: OverlayProps) {
  const isMobile = useIsMobile()

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange} onOpenChangeComplete={onOpenChangeComplete}>
        {/* El botón de cierre es propio: centrado con el título y con la X alineada al contenido */}
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="mx-auto max-h-[90dvh] max-w-xl gap-0 overflow-y-auto rounded-t-2xl px-5 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] data-nested:max-w-lg"
        >
          <SheetHeader className="p-0 pr-12 pb-4">
            <SheetTitle className="text-lg font-semibold">{title}</SheetTitle>
            {description && <SheetDescription>{description}</SheetDescription>}
          </SheetHeader>
          {children}
          <SheetClose render={<Button variant="ghost" size="icon" className="absolute top-8.5 right-2 -translate-y-1/2" />}>
            <XIcon aria-hidden />
            <span className="sr-only">{OVERLAY_TEXT.close}</span>
          </SheetClose>
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} onOpenChangeComplete={onOpenChangeComplete}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100dvh-4rem)] gap-5 overflow-y-auto p-6 sm:max-w-lg data-nested:sm:max-w-md"
      >
        <DialogHeader className="pr-10">
          <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {children}
        <DialogClose render={<Button variant="ghost" size="icon" className="absolute top-9.5 right-3 -translate-y-1/2" />}>
          <XIcon aria-hidden />
          <span className="sr-only">{OVERLAY_TEXT.close}</span>
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}

// Acciones al pie, separadas por una línea de lado a lado. La principal va primero:
// queda arriba y a todo el ancho en la hoja, y a la derecha en el diálogo
function OverlayFooter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("-mx-5 flex flex-col gap-2 border-t px-5 pt-5 lg:-mx-6 lg:flex-row-reverse lg:px-6", className)}>
      {children}
    </div>
  )
}

export { Overlay, OverlayFooter }
