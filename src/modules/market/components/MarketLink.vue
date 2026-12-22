<script setup lang="ts">
/**
 * The way into the market from the list pages: one quiet icon in the page
 * header, where it covers nothing.
 *
 * Shown on every platform — the market's built-in tab works offline and
 * needs no account, so there is always something behind it.
 */
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import { Store } from "@lucide/vue"
import { AppButton, AppIcon } from "@/components/ui"

const { t } = useI18n()
const router = useRouter()
</script>

<template>
  <AppButton
    icon-only
    variant="text"
    size="md"
    :title="t('market.title')"
    :aria-label="t('market.title')"
    @click="router.push('/market')"
  >
    <AppIcon :icon="Store" size="md" />
  </AppButton>
</template>
