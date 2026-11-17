<script setup lang="ts">
import { ref } from "vue"
import { AppCard, AppModal, AppIcon } from "@/components/ui"
import { Flag, Link2, ImagePlus, Shield, Smile } from "@lucide/vue"
import { useI18n } from "vue-i18n"

defineProps<{ hideFlag?: boolean; showFace?: boolean; showCrest?: boolean }>()

const emit = defineEmits<{
  close: []
  "select-flag": []
  "select-url": []
  "select-gallery": []
  "select-face": []
  "select-crest": []
}>()

const { t } = useI18n()

const modal = ref<InstanceType<typeof AppModal> | null>(null)

// The parent unmounts this chooser as it opens the next step, so the choice is
// reported only after the exit animation has played.
function choose(
  event: "select-flag" | "select-url" | "select-gallery" | "select-face" | "select-crest"
) {
  modal.value?.close(() => (emit as (e: typeof event) => void)(event))
}
</script>

<template>
  <AppModal
    ref="modal"
    :title="t('teams.form.imageSourceTitle')"
    :z-index="210"
    @close="emit('close')"
  >
    <AppCard variant="outlined" class="source-list">
      <button v-if="showFace" type="button" class="source-btn" @click="choose('select-face')">
        <AppIcon :icon="Smile" size="md" />
        <span>{{ t("players.form.faceSource") }}</span>
      </button>
      <button v-if="showCrest" type="button" class="source-btn" @click="choose('select-crest')">
        <AppIcon :icon="Shield" size="md" />
        <span>{{ t("teams.crest.sourceOption") }}</span>
      </button>
      <button v-if="!hideFlag" type="button" class="source-btn" @click="choose('select-flag')">
        <AppIcon :icon="Flag" size="md" />
        <span>{{ t("teams.form.imageSourceFlag") }}</span>
      </button>
      <button type="button" class="source-btn" @click="choose('select-url')">
        <AppIcon :icon="Link2" size="md" />
        <span>{{ t("teams.form.imageSourceUrl") }}</span>
      </button>
      <button type="button" class="source-btn" @click="choose('select-gallery')">
        <AppIcon :icon="ImagePlus" size="md" />
        <span>{{ t("teams.form.imageSourceGallery") }}</span>
      </button>
    </AppCard>
  </AppModal>
</template>

<style scoped>
/* One grouped list: the options are rows split by hairlines, not five boxes. */
.source-list :deep(.card-body) {
  display: flex;
  flex-direction: column;
}

.source-btn {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  width: 100%;
  min-height: 52px;
  padding: var(--sp-3) var(--sp-4);
  background: none;
  border: none;
  border-radius: 0;
  color: var(--text);
  font-family: var(--font-ui);
  font-size: var(--fs-md);
  font-weight: 600;
  text-align: start;
  cursor: pointer;
  transition: background var(--dur-fast) var(--ease);
}
.source-btn + .source-btn {
  border-top: 1px solid var(--border-light);
}
.source-btn :deep(svg) {
  flex-shrink: 0;
  color: var(--accent);
}
.source-btn:hover {
  background: var(--bg-hover);
  border-color: var(--border-light);
  color: var(--text);
  box-shadow: none;
}
.source-btn:active {
  background: var(--bg-hover);
  transform: none;
}
.source-btn:focus-visible {
  outline: none;
  box-shadow: inset var(--focus-ring);
}

@media (prefers-reduced-motion: reduce) {
  .source-btn {
    transition: none;
  }
}
</style>
