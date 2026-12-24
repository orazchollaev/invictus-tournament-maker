/** The widest and tallest an image is made at; more pixels would only cost memory. */
const MAX_WIDTH = 1080
const MAX_HEIGHT = 1920
const QUALITY = 0.82

/** Reads a picked photo as a JPEG data URL small enough to keep and to draw. */
export async function readPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    // Covers the largest image it can sit behind, and is never blown up.
    const scale = Math.min(
      1,
      Math.max(MAX_WIDTH / img.naturalWidth, MAX_HEIGHT / img.naturalHeight)
    )
    const canvas = document.createElement("canvas")
    canvas.width = Math.min(MAX_WIDTH * 2, Math.round(img.naturalWidth * scale))
    canvas.height = Math.min(MAX_HEIGHT, Math.round(img.naturalHeight * scale))
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("no canvas")
    const w = img.naturalWidth * scale
    const h = img.naturalHeight * scale
    ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
    return canvas.toDataURL("image/jpeg", QUALITY)
  } finally {
    URL.revokeObjectURL(url)
  }
}
