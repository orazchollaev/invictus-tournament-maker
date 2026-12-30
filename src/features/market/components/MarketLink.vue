<script setup lang="ts">
/**
 * The way into the market from the list pages: one icon in the page header,
 * the same as the ⋯ beside it.
 *
 * Shown on every platform — the market's built-in tab works offline and
 * needs no account, so there is always something behind it.
 */
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import { Store } from "@lucide/vue"
import { AppButton, AppIcon } from "@/shared/ui"

const { t } = useI18n()
const router = useRouter()
</script>

<template>
  <AppButton
    icon-only
    :title="t('market.title')"
    :aria-label="t('market.title')"
    @click="router.push('/market')"
  >
    <AppIcon :icon="Store" size="md" />
  </AppButton>
</template>
