import { cn } from "cn"
import { Upload } from "lucide-react"
import { type ChangeEvent, type DragEvent, type ReactNode, useEffect, useId, useState } from "react"
import { OverlayFooter } from "@/components/overlay"
import { IconTile } from "@/components/reui/icon-tile"
import { Button } from "@/components/ui/button"
import { EXPENSE_IMAGE } from "@/features/recurring-expenses/constants"
import { resizeImage } from "@/features/recurring-expenses/utils/resize-image"

const ACCEPTED = ["image/jpeg", "image/png", "image/webp"]
const MAX_BYTES = 5 * 1024 * 1024

type ImageFormProps = {
  // La que tiene hoy o el ícono de la categoría
  current: ReactNode
  hasImage: boolean
  onSave: (image: Blob) => Promise<void>
  onRemove: () => Promise<void>
}

function ImageForm({ current, hasImage, onSave, onRemove }: ImageFormProps) {
  const inputId = useId()
  const [picked, setPicked] = useState<{ image: Blob; preview: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    const preview = picked?.preview
    return () => {
      if (preview) URL.revokeObjectURL(preview)
    }
  }, [picked])

  async function pick(file: File | undefined) {
    if (!file) return
    setError(null)
    if (!ACCEPTED.includes(file.type)) return setError(EXPENSE_IMAGE.wrongType)
    if (file.size > MAX_BYTES) return setError(EXPENSE_IMAGE.tooBig)
    try {
      const image = await resizeImage(file)
      setPicked({ image, preview: URL.createObjectURL(image) })
    } catch {
      setError(EXPENSE_IMAGE.unreadable)
    }
  }

  async function run(action: () => Promise<void>, failed: string) {
    setError(null)
    setIsSaving(true)
    try {
      await action()
    } catch {
      setError(failed)
    } finally {
      setIsSaving(false)
    }
  }

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    void pick(event.target.files?.[0])
    // Así elegir de nuevo el mismo archivo vuelve a avisar
    event.target.value = ""
  }

  function onDrop(event: DragEvent) {
    event.preventDefault()
    setIsDragging(false)
    void pick(event.dataTransfer.files[0])
  }

  return (
    <div className="flex flex-col gap-4">
      <IconTile size="xl" className="self-center [--icon-tile-size:--spacing(24)]">
        {picked ? <img src={picked.preview} alt={EXPENSE_IMAGE.preview} className="size-full rounded-[inherit] object-cover" /> : current}
      </IconTile>
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed p-4 text-center transition-colors hover:border-primary/40 hover:bg-primary/10 has-focus-visible:border-ring",
          isDragging && "border-primary bg-primary/10",
        )}
      >
        <span className="flex items-center gap-2 text-sm font-medium">
          <Upload aria-hidden className="size-4" />
          {EXPENSE_IMAGE.upload}
        </span>
        <span className="text-xs text-muted-foreground">{EXPENSE_IMAGE.help}</span>
        <input id={inputId} type="file" accept={ACCEPTED.join(",")} aria-label={EXPENSE_IMAGE.upload} onChange={onChange} className="sr-only" />
      </label>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <OverlayFooter>
        <Button disabled={!picked || isSaving} onClick={() => picked && void run(() => onSave(picked.image), EXPENSE_IMAGE.saveFailed)}>
          {EXPENSE_IMAGE.save}
        </Button>
        {hasImage && (
          <Button variant="outline" disabled={isSaving} onClick={() => void run(onRemove, EXPENSE_IMAGE.removeFailed)}>
            {EXPENSE_IMAGE.remove}
          </Button>
        )}
      </OverlayFooter>
    </div>
  )
}

export { ImageForm }
