import { addYears, format, parse, startOfDay } from "date-fns"
import { es } from "date-fns/locale"
import { CalendarIcon } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

const ISO_DAY = "yyyy-MM-dd"

type DatePickerProps = {
  id?: string
  // Día en formato `yyyy-MM-dd`, o vacío si todavía no eligió
  value: string
  onChange: (value: string) => void
  placeholder?: string
  invalid?: boolean
  describedBy?: string
  // Por defecto, de hoy a un año: los usos son "próximo pago" y "próximo cobro"
  min?: Date
  max?: Date
}

// Se lee como día local: `new Date("2027-01-05")` es medianoche UTC y en Argentina caería el 4
function toDate(value: string): Date | undefined {
  if (value === "") return undefined
  const date = parse(value, ISO_DAY, new Date())
  return Number.isNaN(date.getTime()) ? undefined : date
}

function DatePicker({ id, value, onChange, placeholder = "Elegí una fecha", invalid, describedBy, min, max }: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const selected = toDate(value)
  const today = startOfDay(new Date())
  const from = min ?? today
  const to = max ?? addYears(today, 1)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            aria-invalid={invalid ? true : undefined}
            aria-describedby={describedBy}
            className="w-full justify-start px-3 font-normal active:scale-100 aria-invalid:border-destructive aria-invalid:ring-0 dark:aria-invalid:ring-0"
          />
        }
      >
        <CalendarIcon aria-hidden />
        {selected ? (
          <span className="tabular-nums">{format(selected, "d 'de' MMMM 'de' yyyy", { locale: es })}</span>
        ) : (
          <span className="text-muted-foreground">{placeholder}</span>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          disabled={{ before: from, after: to }}
          startMonth={selected && selected < from ? selected : from}
          endMonth={selected && selected > to ? selected : to}
          onSelect={(date) => {
            if (!date) return
            onChange(format(date, ISO_DAY))
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}

export { DatePicker }
