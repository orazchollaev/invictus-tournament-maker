<script setup lang="ts">
/**
 * Picks what to draw and in which shape before an image is made: the
 * standard image, or a 1080×1920 story for Shorts, Reels and TikTok. Every look
 * can be tried on the image itself; making one that is Pro asks for the ad.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { ImageDown, Play } from "@lucide/vue"
import { AppButton, AppButtonGroup, AppField, AppIcon, AppSheet } from "@/components/ui"
import type { ShareImageFormat, ShareImageKind } from "@/modules/tournament/types"
import { usePro } from "@/modules/pro/composables/usePro"
import { FREE_LOOK } from "@/modules/pro/constants"
import type { PosterLook } from "@/modules/pro/types"
import { lookNeedsPro } from "@/modules/pro/utils/proPass"
import PosterLookPicker from "./PosterLookPicker.vue"
import PosterPreview from "./PosterPreview.vue"

const props = defineProps<{
  /** The images on offer; one entry hides the picker. */
  kinds: ShareImageKind[]
  /** Kinds shown but not ready yet (no champion so far). */
  disabledKinds?: ShareImageKind[]
  /** The kind picked when the sheet opens, e.g. from the awards sheet. */
  initialKind?: ShareImageKind
  /** The champion's (or the favourite's) colour, for the style that takes it. */
  teamColor?: string
}>()

const emit = defineEmits<{
  close: []
  create: [kind: ShareImageKind, format: ShareImageFormat]
}>()

defineSlots<{ preview(props: { kind: ShareImageKind; format: ShareImageFormat }): unknown }>()

const { t } = useI18n()
const { pro, available, loading, pitch, unlock } = usePro()

// Without Pro the sheet opens on the free look, so the free image stays one tap away.
const look = ref<PosterLook>({ ...(pro.active ? pro.saved : FREE_LOOK) })
const locked = computed(() => !pro.active && lookNeedsPro(look.value))

const kind = ref<string>(
  props.initialKind ?? props.kinds.find((k) => !props.disabledKinds?.includes(k)) ?? "poster"
)
const format = ref<string>("standard")

const kindOptions = computed(() =>
  props.kinds.map((k) => ({
    value: k,
    label: k === "awards" ? t("awards.title") : t(`shareImage.kinds.${k}`),
    disabled: props.disabledKinds?.includes(k),
  }))
)
const formatOptions = computed(() => [
  {
    value: "standard",
    label:
      kind.value === "poster" || kind.value === "awards"
        ? t("shareImage.full")
        : t("shareImage.square"),
  },
  { value: "story", label: t("shareImage.story") },
])

async function create() {
  if (locked.value && !(await unlock("poster"))) return
  if (pro.active) pro.saveLook(look.value)
  emit("create", kind.value as ShareImageKind, format.value as ShareImageFormat)
}
</script>

<template>
  <AppSheet :title="t('tournament.shareImage')" width="400px" @close="emit('close')">
    <div class="share-body">
      <PosterPreview :look="look" :team-color="teamColor">
        <slot name="preview" :kind="kind as ShareImageKind" :format="format as ShareImageFormat" />
      </PosterPreview>
      <AppField v-if="kinds.length > 1" :label="t('shareImage.image')" layout="stack">
        <AppButtonGroup v-model="kind" :options="kindOptions" block />
      </AppField>
      <AppField
        :label="t('shareImage.format')"
        :hint="format === 'story' ? t('shareImage.storyHint') : undefined"
        layout="stack"
      >
        <AppButtonGroup v-model="format" :options="formatOptions" block />
      </AppField>
      <PosterLookPicker v-model="look" :locked="!pro.active" :team-color="teamColor" />
      <p v-if="locked" class="share-pitch">{{ available ? pitch : t("pro.androidOnly") }}</p>
    </div>
    <template #footer>
      <div class="share-footer">
        <AppButton @click="emit('close')">{{ t("common.cancel") }}</AppButton>
        <AppButton variant="filled" :disabled="loading || (locked && !available)" @click="create">
          <AppIcon :icon="locked ? Play : ImageDown" />
          {{ loading ? t("pro.loading") : locked ? t("pro.unlock") : t("shareImage.create") }}
        </AppButton>
      </div>
    </template>
  </AppSheet>
</template>

<style scoped>
.share-body {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
  padding: var(--sp-4);
}
.share-pitch {
  margin: 0;
  font-size: var(--fs-sm);
  line-height: 1.45;
  color: var(--text-muted);
}
.share-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-2);
  padding: var(--sp-3) var(--sp-4) var(--sp-4);
}
</style>
