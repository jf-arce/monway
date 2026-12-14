import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

const NO_DAY = ""
const MONTH_DAY_MAX = 31

const DAYS = [
  { value: NO_DAY, label: "Sin definir" },
  ...Array.from({ length: MONTH_DAY_MAX }, (_, index) => ({
    value: String(index + 1),
    label: `Día ${index + 1}`,
  })),
]

type DaySelectProps = {
  id: string
  // Un día del mes como texto, o vacío si no se eligió
  value: string
  onChange: (day: string) => void
  invalid?: boolean
  describedBy?: string
}

// El cierre y el vencimiento se repiten todos los meses: se elige solo el día, sin mes ni año
function DaySelect({ id, value, onChange, invalid, describedBy }: DaySelectProps) {
  return (
    <Select
      items={DAYS}
      value={value}
      onValueChange={(next) => {
        const day = DAYS.find((candidate) => candidate.value === next)
        if (day) onChange(day.value)
      }}
    >
      <SelectTrigger id={id} aria-invalid={invalid ? true : undefined} aria-describedby={describedBy}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {DAYS.map((day) => (
          <SelectItem key={day.value} value={day.value}>
            {day.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export { DaySelect }
