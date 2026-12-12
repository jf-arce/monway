import { Check } from "lucide-react"
import { HOUSEHOLD_COLORS, CREATE_HOUSEHOLD } from "@/features/households/constants"
import { readableForeground } from "@/features/households/utils/readable-foreground"
import { cn } from "cn"

type ColorPickerProps = {
  value: string
  onChange: (color: string) => void
  "aria-labelledby": string
}

const sameColor = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

// Colores sugeridos y uno libre. El elegido lleva una tilde: no depende solo del color
function ColorPicker({ value, onChange, "aria-labelledby": labelledBy }: ColorPickerProps) {
  const isCustom = !HOUSEHOLD_COLORS.some((color) => sameColor(color.value, value))

  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="flex flex-wrap gap-2">
      {HOUSEHOLD_COLORS.map((color) => {
        const checked = sameColor(color.value, value)
        return (
          <button
            key={color.value}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={color.name}
            onClick={() => onChange(color.value)}
            style={{ backgroundColor: color.value, color: readableForeground(color.value) }}
            className="flex size-11 items-center justify-center rounded-full border border-transparent outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring"
          >
            {checked && <Check className="size-5" aria-hidden />}
          </button>
        )
      })}
      <label
        className={cn(
          "relative flex size-11 cursor-pointer items-center justify-center rounded-full border border-dashed text-xs text-muted-foreground has-focus-visible:border-ring has-focus-visible:ring-2 has-focus-visible:ring-ring",
          isCustom && "border-solid",
        )}
        style={isCustom ? { backgroundColor: value, color: readableForeground(value) } : undefined}
      >
        {isCustom ? <Check className="size-5" aria-hidden /> : "+"}
        <span className="sr-only">{CREATE_HOUSEHOLD.customColor}</span>
        <input
          type="color"
          value={value.toLowerCase()}
          onChange={(event) => onChange(event.target.value)}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
    </div>
  )
}

export { ColorPicker }
