<script setup lang="ts">
import { useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { Home, SearchX } from "@lucide/vue"
import { AppButton, AppCard, AppEmptyState, AppIcon } from "@/components/ui"

const router = useRouter()
const { t } = useI18n()
</script>

<template>
  <div class="page">
    <AppCard padding="md">
      <AppEmptyState :icon="SearchX" title="404" :description="t('notFound.message')">
        <template #action>
          <AppButton variant="filled" @click="router.push('/')">
            <AppIcon :icon="Home" />
            {{ t("notFound.goHome") }}
          </AppButton>
        </template>
      </AppEmptyState>
    </AppCard>
  </div>
</template>
