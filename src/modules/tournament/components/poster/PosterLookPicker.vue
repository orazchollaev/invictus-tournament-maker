<script setup lang="ts">
/** Dresses the image: a style, the user's own photo behind it and their name on it. All but the first style are Pro. */
import { ref } from "vue"
import { useI18n } from "vue-i18n"
import { ImagePlus, Lock } from "@lucide/vue"
import { AppButton, AppField, AppIcon } from "@/components/ui"
import { showAlert } from "@/composables/useDialog"
import { POSTER_STYLES, SIGNATURE_MAX } from "@/modules/pro/constants"
import { readPhoto } from "@/modules/pro/services/photo"
import type { PosterLook } from "@/modules/pro/types"

defineProps<{ locked: boolean; teamColor?: string }>()

const look = defineModel<PosterLook>({ required: true })

const { t } = useI18n()
const fileInput = ref<HTMLInputElement | null>(null)

function patch(change: Partial<PosterLook>) {
  look.value = { ...look.value, ...change }
}

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  // Cleared so picking the same photo again still counts as a change.
  input.value = ""
  if (!file) return
  try {
    patch({ photo: await readPhoto(file) })
  } catch {
    await showAlert(t("pro.photoFailed"))
  }
}
</script>

<template>
  <AppField :label="t('pro.style')" layout="stack">
    <div class="styles">
      <button
        v-for="style in POSTER_STYLES"
        :key="style"
        type="button"
        class="style"
        :aria-pressed="look.style === style"
        @click="patch({ style })"
      >
        <span
          class="skin style-swatch"
          :data-skin="style"
          :style="teamColor ? { '--skin-team': teamColor } : undefined"
        >
          <span class="skin-body style-sample">Aa</span>
          <AppIcon
            v-if="locked && style !== 'standard'"
            :icon="Lock"
            size="xs"
            class="style-lock"
          />
        </span>
        <span class="style-name">{{ t(`pro.names.${style}`) }}</span>
      </button>
    </div>
  </AppField>

  <AppField :label="t('pro.photo')" layout="split">
    <div class="photo">
      <AppButton v-if="look.photo" variant="text" @click="patch({ photo: null })">
        {{ t("common.remove") }}
      </AppButton>
      <AppButton @click="fileInput?.click()">
        <AppIcon :icon="locked ? Lock : ImagePlus" />
        {{ t("pro.choosePhoto") }}
      </AppButton>
      <input ref="fileInput" type="file" accept="image/*" hidden @change="onFile" />
    </div>
  </AppField>

  <AppField layout="stack">
    <template #label>
      <span class="label-lock">
        {{ t("pro.signature") }}
        <AppIcon v-if="locked" :icon="Lock" size="xs" />
      </span>
    </template>
    <input
      type="text"
      class="signature"
      :value="look.signature"
      :maxlength="SIGNATURE_MAX"
      :aria-label="t('pro.signature')"
      placeholder="@…"
      @input="patch({ signature: ($event.target as HTMLInputElement).value })"
    />
  </AppField>
</template>

<style scoped src="./poster-skins.css"></style>
<style scoped>
.styles {
  display: flex;
  gap: var(--sp-2);
  overflow-x: auto;
  padding: 3px 3px var(--sp-1);
}
.style {
  display: flex;
  flex: 0 0 68px;
  flex-direction: column;
  align-items: center;
  gap: var(--sp-1);
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
}
.style-swatch {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border-radius: var(--radius-sm);
  box-shadow: 0 0 0 1px var(--border-light);
}
.style[aria-pressed="true"] .style-swatch {
  outline: 2px solid var(--text);
  outline-offset: 1px;
}
.style-sample {
  font-family: var(--font);
  font-size: var(--fs-lg);
  font-weight: 800;
  color: var(--gold-text);
}
.style-lock {
  position: absolute;
  inset-block-end: 4px;
  inset-inline-end: 4px;
  color: var(--text-muted);
}
.style-name {
  max-width: 100%;
  overflow: hidden;
  font-size: var(--fs-xs);
  color: var(--text-muted);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.style[aria-pressed="true"] .style-name {
  color: var(--text);
}
.photo {
  display: flex;
  gap: var(--sp-1);
}
.label-lock {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
}
.signature {
  width: 100%;
}
</style>
