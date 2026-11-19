<script setup lang="ts">
/**
 * Mount it to make the image: draws the poster off-screen, captures it as a
 * PNG, hands it to the share sheet (or a download on the web) and emits
 * `done`, whatever the outcome. The page mounts it only while exporting, so
 * the poster costs nothing the rest of the time.
 */
import { nextTick, onMounted, ref } from "vue"
import { useI18n } from "vue-i18n"
import { toBlob } from "html-to-image"
import type { Team } from "@/modules/teams/types"
import type { Tournament } from "@/modules/tournament/types"
import { saveFile } from "@/lib/fileShare"
import { showAlert } from "@/composables/useDialog"
import { logEvent } from "@/composables/useAnalytics"
import TournamentPoster from "./TournamentPoster.vue"

const props = defineProps<{
  tournament: Tournament
  teams: Team[]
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

onMounted(async () => {
  try {
    await nextTick()
    const el = host.value?.firstElementChild as HTMLElement | null
    if (!el) throw new Error("poster not rendered")
    await document.fonts?.ready
    await imagesLoaded(el)

    const width = el.scrollWidth
    const height = el.scrollHeight
    const pixelRatio = Math.min(
      2,
      MAX_DIM / width,
      MAX_DIM / height,
      Math.sqrt(MAX_AREA / (width * height))
    )
    const blob = await toBlob(el, { width, height, pixelRatio, imagePlaceholder: BLANK_IMAGE })
    if (!blob) throw new Error("empty capture")

    void logEvent("share_tournament_image", { format: props.tournament.format })
    await saveFile({
      blob,
      filename: `${props.tournament.name}-S${props.tournament.season}.png`,
      title: props.tournament.name,
    })
  } catch {
    await showAlert(t("tournament.shareImageFailed"))
  } finally {
    emit("done")
  }
})
</script>

<template>
  <div ref="host" class="poster-host" aria-hidden="true">
    <TournamentPoster :tournament="tournament" :teams="teams" />
  </div>
</template>

<style scoped>
/* Laid out at full size but out of view: the capture reads the real layout. */
.poster-host {
  position: fixed;
  top: 0;
  left: -100000px;
  pointer-events: none;
}
</style>
