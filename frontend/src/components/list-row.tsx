import type { ReactNode } from "react"
import { IconTile } from "@/components/reui/icon-tile"
import { useIsCompact } from "@/hooks/use-mobile"
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"

type ListRowProps = {
  icon: ReactNode
  title: ReactNode
  // Una línea por cosa, debajo del título
  // Primera línea de detalle, para lo que lleva más que texto, como el medio de pago con su ícono
  lead?: ReactNode
  details: readonly string[]
  amount: string
  // Segunda línea del monto, por ejemplo el equivalente en pesos
  amountDetail?: ReactNode
  // El botón propio de la fila: a la derecha del monto y, en angosto, debajo
  action?: ReactNode
  menu?: ReactNode
  // Quien anima la lista ya pone el `li` por fuera
  as?: "li" | "div"
}

function ListRow({ icon, title, lead, details, amount, amountDetail, action, menu, as: Root = "li" }: ListRowProps) {
  const isCompact = useIsCompact()

  return (
    <Root>
      <Item className={"@container flex-nowrap items-center rounded-none border-0 px-4 py-3"}>
        <ItemMedia>
          <IconTile>{icon}</IconTile>
        </ItemMedia>
        <ItemContent className="min-w-0 gap-0.5">
          <ItemTitle className="line-clamp-none !flex flex-wrap gap-x-2 gap-y-1 text-base leading-6 font-semibold wrap-anywhere">{title}</ItemTitle>
          {lead && (
            <ItemDescription className="line-clamp-none flex flex-wrap items-center gap-x-1 wrap-anywhere">
              {lead}
            </ItemDescription>
          )}
          {details.map((detail) => (
            <ItemDescription key={detail} className="line-clamp-none wrap-anywhere">
              {detail}
            </ItemDescription>
          ))}
          {action && isCompact && <div className="mt-2 flex flex-wrap gap-2">{action}</div>}
        </ItemContent>
        {/* En filas muy angostas el menú va arriba del monto, para dejarle lugar al nombre */}
        <ItemActions className="shrink-0 gap-3 @max-[18rem]:flex-col-reverse @max-[18rem]:items-end @max-[18rem]:gap-1">
          {action && !isCompact && <span className="flex gap-2">{action}</span>}
          <span className="flex flex-col items-end text-right">
            <span className="text-lg leading-6 font-semibold tabular-nums">{amount}</span>
            {amountDetail && <span className="text-xs text-muted-foreground tabular-nums">{amountDetail}</span>}
          </span>
          {menu}
        </ItemActions>
      </Item>
    </Root>
  )
}

export { ListRow }
