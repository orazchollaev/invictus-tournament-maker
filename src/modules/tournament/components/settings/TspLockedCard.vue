<script setup lang="ts">
import { Lock } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { AppCard } from "@/components/ui"

defineProps<{
  title: string
  locked: boolean
  lockedMessage: string
}>()

const { t } = useI18n()
</script>

<template>
  <AppCard variant="outlined" padding="md" :title="title">
    <template v-if="locked" #actions>
      <span class="tsp-lock-tag">
        <Lock :size="10" />
        {{ t("tournament.settingsPage.locked") }}
      </span>
    </template>
    <template v-if="!locked">
      <slot />
    </template>
    <div v-else class="tsp-locked-banner">
      <Lock :size="12" />
      {{ lockedMessage }}
    </div>
  </AppCard>
</template>

<style src="./settings.css"></style>
