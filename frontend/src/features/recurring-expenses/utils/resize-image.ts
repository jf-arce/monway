const SIDE = 128

// Recorta al centro en cuadrado y achica antes de subir, para no mandar una foto entera
async function resizeImage(file: File): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" })
  const side = Math.min(image.width, image.height)
  const canvas = document.createElement("canvas")
  canvas.width = SIDE
  canvas.height = SIDE
  const context = canvas.getContext("2d")
  if (!context) throw new Error("Sin canvas")
  context.imageSmoothingQuality = "high"
  context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, SIDE, SIDE)
  image.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Sin imagen"))), "image/webp", 0.9),
  )
}

export { resizeImage }
