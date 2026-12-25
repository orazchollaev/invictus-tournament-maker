<script setup lang="ts">
import { useSettingsStore } from "@/data/settings/store"
import { useI18n } from "vue-i18n"
import { LOCALES } from "@/shared/i18n"
import { AppCard, AppField, AppSelect } from "@/shared/ui"
import FlagCircle from "@/features/teams/components/FlagCircle.vue"
import { logEvent } from "@/shared/composables/useAnalytics"
import type { Locale } from "@/shared/i18n"

const { t } = useI18n()
const settings = useSettingsStore()

/* Logged from the control rather than from the store's locale watcher: that
   watcher also fires when the persisted value hydrates on launch, which
   would count every app start as a deliberate switch. */
function selectLocale(value: string) {
  const next = value as Locale
  if (next === settings.locale) return
  const from = settings.locale
  settings.locale = next
  void logEvent("locale_changed", { from, to: next })
}
</script>

<template>
  <AppCard padding="md">
    <AppField layout="split" :label="t('settings.language.label')">
      <AppSelect
        :model-value="settings.locale"
        :options="LOCALES"
        @update:model-value="selectLocale"
      >
        <template #value="{ option }">
          <span v-if="option" class="lang-row">
            <FlagCircle :code="option.flag" :size="18" />
            {{ option.label }}
          </span>
        </template>
        <template #option="{ option }">
          <span class="lang-row">
            <FlagCircle :code="option.flag" :size="18" />
            {{ option.label }}
          </span>
        </template>
      </AppSelect>
    </AppField>
  </AppCard>
</template>

<style scoped>
.lang-row {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-2);
}
</style>
