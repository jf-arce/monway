import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { DayPicker, type ChevronProps } from "react-day-picker"
import { es } from "react-day-picker/locale"
import { cn } from "cn"

import { buttonVariants } from "@/components/ui/button"

// El hover de los menús: el gris de `muted` en modo oscuro es el del fondo del desplegable y no se ve
const HOVER = "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent"

function Chevron({ orientation, className }: ChevronProps) {
  const Icon = orientation === "left" ? ChevronLeftIcon : ChevronRightIcon
  return <Icon className={cn("size-4", className)} aria-hidden />
}

// Los días miden 44 px para que se toquen bien en el celular
function Calendar({ className, classNames, ...props }: React.ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      locale={es}
      weekStartsOn={1}
      showOutsideDays
      className={cn("p-2", className)}
      classNames={{
        root: "w-fit",
        months: "relative flex flex-col",
        month: "flex flex-col gap-2",
        month_caption: "flex h-11 items-center justify-center px-11",
        caption_label: "text-sm font-medium capitalize",
        nav: "absolute inset-x-0 top-0 flex items-center justify-between",
        button_previous: cn(buttonVariants({ variant: "ghost", size: "icon" }), HOVER),
        button_next: cn(buttonVariants({ variant: "ghost", size: "icon" }), HOVER),
        month_grid: "w-full border-collapse",
        weekdays: "flex",
        weekday: "flex size-11 items-center justify-center text-xs font-normal text-muted-foreground capitalize",
        week: "flex",
        day: "size-11 p-0 text-center text-sm",
        day_button: cn(
          buttonVariants({ variant: "ghost" }),
          HOVER,
          "size-11 cursor-pointer p-0 font-normal tabular-nums aria-selected:bg-primary aria-selected:text-primary-foreground aria-selected:hover:bg-primary aria-selected:hover:text-primary-foreground dark:aria-selected:hover:bg-primary"
        ),
        today: "font-semibold underline underline-offset-4",
        outside: "text-muted-foreground opacity-60",
        disabled: "opacity-40",
        hidden: "invisible",
        ...classNames,
      }}
      components={{ Chevron }}
      {...props}
    />
  )
}

export { Calendar }
