// shared/lib/fileShare.ts
//
// Handing a generated file to the user, on every platform the app runs on.
//
// Android's system WebView — what a Capacitor build actually runs in — has no
// download manager wired to `<a download>` and no Web Share API, so both
// silently no-op there. A native build has to write the bytes to cache and
// pass the URI to the OS share sheet instead. The browser keeps the two web
// routes: Share when it can take files, a download link when it cannot.
import { Capacitor } from "@capacitor/core"
import { bytesToBase64 } from "./gzip"

export interface SaveFileOptions {
  /** The file itself. */
  blob: Blob
  filename: string
  /** Shown as the share sheet's title. Defaults to the filename. */
  title?: string
  /** False goes straight to a download in the browser, for a file meant to be kept. */
  webShare?: boolean
}

/** Closing the share sheet rejects too ("Share canceled"), and is not a failure. */
function isCancel(error: unknown): boolean {
  if (error instanceof Error && error.name === "AbortError") return true
  return /cancel/i.test(error instanceof Error ? error.message : String(error))
}

async function shareNative(blob: Blob, filename: string, title: string): Promise<void> {
  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import("@capacitor/filesystem"),
    import("@capacitor/share"),
  ])
  // No `encoding` option — that would write the base64 text itself as the
  // file's contents rather than the bytes it stands for.
  const written = await Filesystem.writeFile({
    path: filename,
    data: bytesToBase64(new Uint8Array(await blob.arrayBuffer())),
    directory: Directory.Cache,
  })
  try {
    await Share.share({ title, url: written.uri, dialogTitle: title })
  } catch (error) {
    if (!isCancel(error)) throw error
  }
}

/**
 * Save a generated file, whichever way this platform allows.
 *
 * Resolves once the file has been handed over, or once the user has walked away
 * from the share sheet. Rejects when it could not be made or shared: there is no
 * second route on a phone, so the caller has to say so.
 */
export async function saveFile({
  blob,
  filename,
  title,
  webShare = true,
}: SaveFileOptions): Promise<void> {
  const shareTitle = title ?? filename

  if (Capacitor.isNativePlatform()) return shareNative(blob, filename, shareTitle)

  if (webShare && typeof navigator.share === "function") {
    try {
      const file = new File([blob], filename, { type: blob.type })
      const shareData = { title: shareTitle, files: [file] }
      if (navigator.canShare?.(shareData)) {
        await navigator.share(shareData)
        return
      }
    } catch {
      // Share cancelled or unsupported: fall through to the download.
    }
  }

  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  // Revoking on the same tick can abort a download that has not actually started
  // yet: the click only queues one.
  setTimeout(() => URL.revokeObjectURL(url), 0)
}
