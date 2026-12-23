// Para un botón que abre una lista con buscador: mismo borde y estado de foco y error que `Input` y `SelectTrigger`,
// sin anillo, solo cambia el color del borde
const PICKER_TRIGGER_CLASS =
  "active:scale-100 h-(--input-button-height) w-full justify-start gap-2 border-input bg-transparent px-3 text-base font-normal hover:bg-transparent aria-expanded:bg-transparent focus-visible:border-ring focus-visible:ring-0 aria-invalid:border-destructive aria-invalid:ring-0 md:text-sm dark:border-input dark:bg-input/30 dark:hover:bg-input/50 dark:aria-expanded:bg-input/30 dark:focus-visible:border-ring dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-0"

export { PICKER_TRIGGER_CLASS }
