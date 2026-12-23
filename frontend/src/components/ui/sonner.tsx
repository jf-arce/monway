import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      // La app es siempre oscura
      theme="dark"
      className="toaster group"
      icons={{
        success: (
          <CircleCheckIcon className="size-4" />
        ),
        info: (
          <InfoIcon className="size-4" />
        ),
        warning: (
          <TriangleAlertIcon className="size-4" />
        ),
        error: (
          <OctagonXIcon className="size-4" />
        ),
        loading: (
          <Loader2Icon className="size-4 animate-spin" />
        ),
      }}
      style={
        {
          // Sonner trae su propia tipografía
          fontFamily: "inherit",
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        style: { fontSize: "0.875rem" },
        classNames: {
          toast: "cn-toast",
          // El botón que trae Sonner mide 24 px y es un bloque claro: va con borde, del color del aviso
          actionButton:
            "h-(--input-button-height)! shrink-0 rounded-lg! border! border-current/40! bg-transparent! px-3! text-inherit! hover:bg-current/10!",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
