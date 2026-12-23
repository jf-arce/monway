import { cn } from "cn"
import type { ReactNode } from "react"
import { IconTile } from "@/components/reui/icon-tile"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { useIsCompact } from "@/hooks/use-mobile"

type ListRowProps = {
  icon: ReactNode
  title: ReactNode
  badges?: ReactNode
  // Primera línea de detalle, para lo que lleva más que texto, como el medio de pago con su ícono
  lead?: ReactNode
  details?: readonly string[]
  amount: string
  // Segunda línea del monto, por ejemplo el equivalente en pesos
  amountDetail?: ReactNode
  // El botón propio de la fila: a la derecha del monto y, en angosto, debajo
  action?: ReactNode
  menu?: ReactNode
  // Lo que ya no pide nada
  dimmed?: boolean
  // La que se vino a buscar: se trae a la vista y se resalta un momento
  highlighted?: boolean
  // La forma de celular también en escritorio, para las que van en una columna angosta
  stacked?: boolean
  // Quien anima la lista ya pone el `li` por fuera
  as?: "li" | "div"
}

// Fuera del componente para que no vuelva a desplazar en cada render
const bringIntoView = (node: HTMLElement | null) => node?.scrollIntoView({ block: "center" })

function ListRow({
  icon,
  title,
  badges,
  lead,
  details = [],
  amount,
  amountDetail,
  action,
  menu,
  dimmed = false,
  highlighted = false,
  stacked = false,
  as: Root = "li",
}: ListRowProps) {
  const isCompact = useIsCompact() || stacked

  const heading = (
    <ItemTitle
      className={cn(
        "line-clamp-none !flex min-w-0 flex-wrap gap-x-2 gap-y-1 text-base leading-6 font-semibold wrap-anywhere",
        dimmed && "font-medium text-muted-foreground",
      )}
    >
      {title}
      {!isCompact && badges}
    </ItemTitle>
  )
  const value = (
    <span className="flex shrink-0 flex-col items-end text-right tabular-nums">
      <span
        className={cn(
          "leading-6 font-semibold",
          // En celular el monto comparte la línea con el nombre: más chico para dejarle lugar
          isCompact ? "text-base" : "text-lg",
          dimmed && "font-medium text-muted-foreground",
        )}
      >
        {amount}
      </span>
      {amountDetail && <span className="text-xs text-muted-foreground">{amountDetail}</span>}
    </span>
  )
  const below = (
    <>
      {lead && <ItemDescription className="line-clamp-none flex min-w-0 items-center gap-x-1">{lead}</ItemDescription>}
      {details.map((detail) => (
        <ItemDescription key={detail} className="line-clamp-none wrap-anywhere">
          {detail}
        </ItemDescription>
      ))}
    </>
  )

  return (
    <Root ref={highlighted ? bringIntoView : undefined} className={cn(highlighted && "row-highlight")}>
      <Item className={cn("flex-nowrap rounded-none border-0 px-4 py-3", isCompact ? "items-start" : "items-center")}>
        <ItemMedia>
          <IconTile className={cn(dimmed && "text-muted-foreground")}>{icon}</IconTile>
        </ItemMedia>
        {isCompact ? (
          // El monto va en la línea del nombre, así el detalle usa todo el ancho
          <ItemContent className="min-w-0 gap-0.5">
            <div className="flex items-start gap-1.5">
              <div className="min-w-0 flex-1">{heading}</div>
              {value}
              {/* El botón mide 44 px: sobresale para no separar el nombre del detalle */}
              {menu && <div className="-my-2.5 -mr-3 -ml-1 shrink-0">{menu}</div>}
            </div>
            {badges && <div className="flex flex-wrap gap-1 empty:hidden">{badges}</div>}
            {below}
            {action && <div className="mt-2 flex flex-wrap gap-2">{action}</div>}
          </ItemContent>
        ) : (
          <>
            <ItemContent className="min-w-0 gap-0.5">
              {heading}
              {below}
            </ItemContent>
            <ItemActions className="shrink-0 gap-3">
              {action && <span className="flex gap-2">{action}</span>}
              {value}
              {menu}
            </ItemActions>
          </>
        )}
      </Item>
    </Root>
  )
}

export { ListRow }
