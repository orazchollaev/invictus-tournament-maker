<script setup lang="ts">
/** Where Pro stands: what one ad gives and the button for it, or the time left. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { Play, Sparkles } from "@lucide/vue"
import { AppButton, AppCard, AppIcon, AppToggleRow } from "@/shared/ui"
import { adConfig } from "@/shared/lib/remoteConfig"
import { usePro } from "../composables/usePro"

const { t } = useI18n()
const { pro, available, loading, pitch, unlock } = usePro()

/** Dev server only: always false in a build, so it never shows there. Turns the pass on and off without an ad. */
const isDev = import.meta.env.DEV
const devPass = computed({
  get: () => pro.active,
  set: (on) => (on ? pro.grant(adConfig.ad_pro_hours) : pro.revoke()),
})
</script>

<template>
  <AppCard padding="md">
    <div class="pro">
      <AppIcon :icon="Sparkles" size="lg" class="pro-icon" />
      <div class="pro-text">
        <strong>{{ t("pro.title") }}</strong>
        <span>{{ pro.active ? t("pro.active", { time: pro.remaining }) : pitch }}</span>
        <span v-if="!pro.active && !available">{{ t("pro.androidOnly") }}</span>
      </div>
    </div>
    <AppButton
      v-if="!pro.active && available"
      variant="filled"
      size="md"
      block
      class="pro-unlock"
      :disabled="loading"
      @click="unlock('settings')"
    >
      <AppIcon :icon="Play" />
      {{ loading ? t("pro.loading") : t("pro.unlock") }}
    </AppButton>
    <AppToggleRow v-if="isDev" v-model="devPass" label="Pro (dev only)" />
  </AppCard>
</template>

<style scoped>
.pro {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-3);
  padding: var(--sp-2) 0;
}
.pro-icon {
  flex-shrink: 0;
  color: var(--gold-text);
}
.pro-text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--sp-1);
  min-width: 0;
  font-size: var(--fs-sm);
  line-height: 1.45;
  color: var(--text-muted);
}
.pro-text strong {
  font-size: var(--fs-base);
  color: var(--text);
}
.pro-unlock {
  margin: var(--sp-1) 0 var(--sp-2);
}
</style>
