<script setup lang="ts">
/**
 * Picks what to draw and in which shape before an image is made: the
 * standard image, or a 1080×1920 story for Shorts, Reels and TikTok.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { ImageDown } from "@lucide/vue"
import { AppButton, AppButtonGroup, AppField, AppIcon, AppSheet } from "@/components/ui"
import type { ShareImageFormat, ShareImageKind } from "@/modules/tournament/types"

const props = defineProps<{
  /** The images on offer; one entry hides the picker. */
  kinds: ShareImageKind[]
  /** Kinds shown but not ready yet (no champion so far). */
  disabledKinds?: ShareImageKind[]
  /** The kind picked when the sheet opens, e.g. from the awards sheet. */
  initialKind?: ShareImageKind
}>()

const emit = defineEmits<{
  close: []
  create: [kind: ShareImageKind, format: ShareImageFormat]
}>()

const { t } = useI18n()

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

function create() {
  emit("create", kind.value as ShareImageKind, format.value as ShareImageFormat)
}
</script>

<template>
  <AppSheet :title="t('tournament.shareImage')" width="400px" @close="emit('close')">
    <div class="share-body">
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
    </div>
    <template #footer>
      <div class="share-footer">
        <AppButton @click="emit('close')">{{ t("common.cancel") }}</AppButton>
        <AppButton variant="filled" @click="create">
          <AppIcon :icon="ImageDown" />
          {{ t("shareImage.create") }}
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
.share-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-2);
  padding: var(--sp-3) var(--sp-4) var(--sp-4);
}
</style>
