<script setup lang="ts">
/** The sheets a settings row opens; which one is in useSettingActions. */
import { ref } from "vue"
import { onBeforeRouteLeave } from "vue-router"
import { useI18n } from "vue-i18n"
import { Check } from "@lucide/vue"
import { AppIcon, AppSheet } from "@/shared/ui"
import { useSettingsStore } from "@/data/settings/store"
import MusicTracksSheet from "@/features/music/components/MusicTracksSheet.vue"
import ProCard from "@/features/pro/components/ProCard.vue"
import FlagCircle from "@/features/teams/components/FlagCircle.vue"
import { logEvent } from "@/shared/composables/useAnalytics"
import { LOCALES, type Locale } from "@/shared/i18n"
import { useSettingActions } from "../composables/useSettingActions"
import SettingsAboutModal from "./SettingsAboutModal.vue"

const { t } = useI18n()
const settings = useSettingsStore()
const { sheet } = useSettingActions()
const languages = ref<InstanceType<typeof AppSheet> | null>(null)

/* Logged here rather than from the store's locale watcher: that watcher also
   fires when the persisted value hydrates on launch, which would count every
   app start as a deliberate switch. */
function pickLanguage(to: Locale) {
  const from = settings.locale
  if (to !== from) {
    settings.locale = to
    void logEvent("locale_changed", { from, to })
  }
  languages.value?.close()
}

onBeforeRouteLeave(() => {
  sheet.value = null
})
</script>

<template>
  <AppSheet
    v-if="sheet === 'language'"
    ref="languages"
    :title="t('settings.language.label')"
    @close="sheet = null"
  >
    <div class="languages">
      <button
        v-for="locale in LOCALES"
        :key="locale.value"
        type="button"
        class="language"
        :lang="locale.value === 'in' ? 'hi' : locale.value"
        :aria-current="locale.value === settings.locale || undefined"
        @click="pickLanguage(locale.value)"
      >
        <FlagCircle :code="locale.flag" :size="22" />
        <span>{{ locale.label }}</span>
        <AppIcon v-if="locale.value === settings.locale" :icon="Check" size="sm" />
      </button>
    </div>
  </AppSheet>
  <AppSheet v-else-if="sheet === 'pro'" :title="t('pro.title')" @close="sheet = null">
    <div class="pro"><ProCard /></div>
  </AppSheet>
  <MusicTracksSheet v-else-if="sheet === 'track'" @close="sheet = null" />
  <SettingsAboutModal v-else-if="sheet === 'about'" @close="sheet = null" />
</template>

<style scoped>
.languages {
  padding-bottom: var(--safe-bottom);
}
.language {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  width: 100%;
  min-height: 48px;
  padding: 0 var(--sp-4);
  border: 0;
  border-radius: 0;
  background: none;
  font-family: var(--font-ui);
  font-size: var(--fs-base);
  text-align: start;
  color: var(--text);
  cursor: pointer;
}
.language + .language {
  border-top: 1px solid var(--border-light);
}
.language span {
  flex: 1;
}
.language[aria-current] {
  font-weight: 700;
}
.language[aria-current] > :deep(svg:last-child) {
  color: var(--accent);
}
.language:focus-visible {
  box-shadow: inset var(--focus-ring);
}
.pro {
  padding: var(--sp-3) var(--sp-3) calc(var(--sp-3) + var(--safe-bottom));
}
</style>
