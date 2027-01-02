import { computed, ref, watch } from "vue"
import { defineStore } from "pinia"
import { FREE_LOOK, POSTER_STYLES, PRO_FONTS, PRO_THEMES, SIGNATURE_MAX } from "./constants"
import type { PosterLook, PosterStyle, ProFont, ProTheme } from "./types"
import { formatRemaining, passActive } from "./proPass"

const HOUR_MS = 3_600_000
const TICK_MS = 30_000

/**
 * The Pro pass and what the user picked with it. The picks outlive the pass:
 * read them through `look`, `activeTheme`, `activeColor` and `activeFont`, which fall back to
 * the free look once it ends and bring the picks back with the next one.
 */
export const useProStore = defineStore("pro", () => {
  const grantedAt = ref(0)
  const until = ref(0)
  const posterStyle = ref<PosterStyle>("standard")
  const posterPhoto = ref<string | null>(null)
  const signature = ref("")
  const theme = ref<ProTheme | null>(null)
  const color = ref<string | null>(null)
  const font = ref<ProFont | null>(null)

  // Not returned, so it is never saved: only the clock the pass is read against.
  const now = ref(Date.now())
  const active = computed(() => passActive(now.value, grantedAt.value, until.value))
  const remaining = computed(() => formatRemaining(until.value - now.value))

  const refresh = () => (now.value = Date.now())
  watch(
    active,
    (on, _was, onCleanup) => {
      if (!on) return
      const timer = setInterval(refresh, TICK_MS)
      onCleanup(() => clearInterval(timer))
    },
    { immediate: true }
  )
  // Timers sleep with the app, so a pass that ran out in the background ends on return.
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", refresh)

  const saved = computed<PosterLook>(() => ({
    style: POSTER_STYLES.includes(posterStyle.value) ? posterStyle.value : "standard",
    photo: posterPhoto.value,
    signature: signature.value,
  }))
  const look = computed<PosterLook>(() => (active.value ? saved.value : { ...FREE_LOOK }))
  const activeTheme = computed(() =>
    active.value && theme.value && Object.hasOwn(PRO_THEMES, theme.value) ? theme.value : null
  )
  const activeColor = computed(() => (active.value ? color.value : null))
  const activeFont = computed(() =>
    active.value && font.value && Object.hasOwn(PRO_FONTS, font.value) ? font.value : null
  )

  function grant(hours: number) {
    refresh()
    grantedAt.value = now.value
    until.value = now.value + hours * HOUR_MS
  }

  function revoke() {
    grantedAt.value = 0
    until.value = 0
  }

  function saveLook(next: PosterLook) {
    posterStyle.value = next.style
    posterPhoto.value = next.photo
    signature.value = next.signature.trim().slice(0, SIGNATURE_MAX)
  }

  return {
    grantedAt,
    until,
    posterStyle,
    posterPhoto,
    signature,
    theme,
    color,
    font,
    active,
    remaining,
    saved,
    look,
    activeTheme,
    activeColor,
    activeFont,
    grant,
    revoke,
    saveLook,
  }
})
