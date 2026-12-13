import { Check, Plus } from "lucide-react"
import {
  ColorPicker as ColorPickerRoot,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerFields,
  ColorPickerPanel,
  ColorPickerSlider,
  ColorPickerTrigger,
  formatColor,
  type ColorPickerI18nOverrides,
} from "@/components/reui/color-picker"
import { HOUSEHOLD_COLORS, CREATE_HOUSEHOLD } from "@/features/households/constants"
import { readableForeground } from "@/features/households/utils/readable-foreground"
import { cn } from "cn"

type ColorPickerProps = {
  value: string
  onChange: (color: string) => void
  "aria-labelledby": string
}

const sameColor = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

const PICKER_I18N: ColorPickerI18nOverrides = {
  labels: {
    placeholder: "Elegir color",
    panelLabel: "Elegir color",
    openPicker: "Abrir el selector de color",
    area: "Color",
    hue: "Tono",
    saturation: "Saturación",
    brightness: "Brillo",
    hex: "HEX",
    format: "Formato del color",
  },
  functions: { getColorName: (color) => formatColor(color, "hex") },
}

const SWATCH_CLASS =
  "relative flex size-11 items-center justify-center rounded-full border border-transparent outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring"

// Colores sugeridos y uno libre. El elegido lleva una tilde: no depende solo del color
function ColorPicker({ value, onChange, "aria-labelledby": labelledBy }: ColorPickerProps) {
  const isCustom = !HOUSEHOLD_COLORS.some((color) => sameColor(color.value, value))

  return (
    <div className="flex flex-wrap gap-2">
      <div role="radiogroup" aria-labelledby={labelledBy} className="contents">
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
              className={SWATCH_CLASS}
            >
              {checked && <Check className="size-5" aria-hidden />}
            </button>
          )
        })}
      </div>
      <ColorPickerRoot
        value={value}
        onValueChange={(next) => next && onChange(next)}
        format="hex"
        i18n={PICKER_I18N}
        aria-label={CREATE_HOUSEHOLD.customColor}
      >
        <ColorPickerTrigger
          variant="outline"
          style={isCustom ? { backgroundColor: value, color: readableForeground(value) } : undefined}
          className={cn(
            "size-11 rounded-full border-dashed p-0 text-muted-foreground",
            isCustom && "border-solid border-transparent",
          )}
        >
          {isCustom ? <Check className="size-5" aria-hidden /> : <Plus className="size-5" aria-hidden />}
        </ColorPickerTrigger>
        <ColorPickerContent>
          <ColorPickerPanel>
            <ColorPickerArea />
            <ColorPickerSlider channel="hue" className="after:absolute after:inset-x-0 after:-inset-y-4" />
            <ColorPickerFields formats={["hex"]} />
          </ColorPickerPanel>
        </ColorPickerContent>
      </ColorPickerRoot>
    </div>
  )
}

export { ColorPicker }
