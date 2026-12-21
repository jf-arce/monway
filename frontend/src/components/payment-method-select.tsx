import { Ban, Plus } from "lucide-react"
import type { ReactNode } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

// Alcanza con estos datos de un medio: la lista llega de afuera porque una feature no importa de otra,
// y el ícono también
type MethodOption = { id: string; name: string; kind: string; icon: ReactNode }

// El alta de un medio se abre encima del diálogo que lo pide, como estado local y no como ruta
type AddMethodSlot = {
  open: boolean
  onOpenChange: (open: boolean) => void
  // Al guardar el medio nuevo queda elegido en el formulario
  onCreated: (id: string) => void
}

type RenderAddMethod = (slot: AddMethodSlot) => ReactNode

const ADD_METHOD = "__add__"
const NO_METHOD = ""

type PaymentMethodSelectProps = {
  id: string
  methods: readonly MethodOption[]
  // Id del medio elegido, o vacío si no hay
  value: string
  onChange: (id: string) => void
  // Sin esto no ofrece agregar un medio
  onAdd?: () => void
  noneLabel: string
  addLabel: string
}

// Lista de medios con la opción de no elegir ninguno y de agregar uno nuevo al final
function PaymentMethodSelect({ id, methods, value, onChange, onAdd, noneLabel, addLabel }: PaymentMethodSelectProps) {
  const items = [
    { value: NO_METHOD, label: noneLabel, icon: <Ban aria-hidden className="text-muted-foreground" /> },
    ...methods.map((option) => ({ value: option.id, label: option.name, icon: option.icon })),
    ...(onAdd ? [{ value: ADD_METHOD, label: addLabel, icon: <Plus aria-hidden className="text-muted-foreground" /> }] : []),
  ].map((item) => ({
    ...item,
    label: (
      <span className="flex min-w-0 items-center gap-2">
        {item.icon}
        <span className="truncate">{item.label}</span>
      </span>
    ),
  }))

  return (
    <Select
      items={items}
      value={value}
      onValueChange={(next) => {
        if (next === null) return
        if (next === ADD_METHOD) onAdd?.()
        else onChange(next)
      }}
    >
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {items.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export { PaymentMethodSelect }
export type { AddMethodSlot, MethodOption, RenderAddMethod }
