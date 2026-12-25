<script setup lang="ts">
/**
 * Mount it to make the image: draws its slot off-screen, captures it as a
 * PNG, hands it to the share sheet (or a download on the web) and emits
 * `done`, whatever the outcome. Callers mount it only while exporting, so the
 * image costs nothing the rest of the time.
 */
import { nextTick, onMounted, ref } from "vue"
import { useI18n } from "vue-i18n"
import { toBlob } from "html-to-image"
import { saveFile } from "@/shared/lib/fileShare"
import { showAlert } from "@/shared/composables/useDialog"
import { logEvent } from "@/shared/composables/useAnalytics"

const props = defineProps<{
  filename: string
  title: string
  /** Analytics label for what was drawn. */
  kind: string
}>()

const emit = defineEmits<{ done: [] }>()

const { t } = useI18n()
const host = ref<HTMLElement | null>(null)

// A canvas past these is silently truncated by mobile WebViews (see
// useBracketExport), so a tall poster gets a lower pixel ratio instead.
const MAX_DIM = 8192
const MAX_AREA = 16_000_000

/** A crest that cannot be fetched (a remote URL without CORS) draws as nothing, not a failure. */
const BLANK_IMAGE = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"

async function imagesLoaded(el: HTMLElement) {
  await Promise.all(
    Array.from(el.querySelectorAll("img")).map((img) => img.decode().catch(() => undefined))
  )
}

/** User text names the file; strip what a file path cannot hold. */
function safeName(name: string) {
  return name.replace(/[\/:*?"<>|]+/g, "_").trim() || "invictus"
}

onMounted(async () => {
  try {
    await nextTick()
    const el = host.value?.firstElementChild as HTMLElement | null
    if (!el) throw new Error("image not rendered")
    await document.fonts?.ready
    await imagesLoaded(el)
    // A story frame scales its content once it is measured; let that land.
    await nextTick()

    // The box, not its scroll size: a story frame clips a taller, scaled-down body.
    const width = el.offsetWidth
    const height = el.offsetHeight
    const pixelRatio = Math.min(
      2,
      MAX_DIM / width,
      MAX_DIM / height,
      Math.sqrt(MAX_AREA / (width * height))
    )
    const blob = await toBlob(el, { width, height, pixelRatio, imagePlaceholder: BLANK_IMAGE })
    if (!blob) throw new Error("empty capture")

    void logEvent("share_tournament_image", { format: props.kind })
    await saveFile({ blob, filename: `${safeName(props.filename)}.png`, title: props.title })
  } catch {
    await showAlert(t("tournament.shareImageFailed"))
  } finally {
    emit("done")
  }
})
</script>

<template>
  <div ref="host" class="capture-host" aria-hidden="true">
    <slot />
  </div>
</template>

<style scoped>
/* Laid out at full size but out of view: the capture reads the real layout. */
.capture-host {
  position: fixed;
  top: 0;
  left: -100000px;
  pointer-events: none;
}
</style>
