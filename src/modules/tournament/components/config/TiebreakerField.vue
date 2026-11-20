<script setup lang="ts">
/**
 * How teams level on points are separated. Never locks: it decides how an
 * existing table is read, so it stays editable after results exist.
 */
import { useI18n } from "vue-i18n"
import { AppCard } from "@/components/ui"
import type { Tiebreaker } from "@/modules/tournament/types"
import TiebreakerOrderList from "./TiebreakerOrderList.vue"

const tiebreaker = defineModel<Tiebreaker>({ required: true })

const { t } = useI18n()
</script>

<template>
  <AppCard variant="outlined" padding="md" :title="t('tournament.create.tiebreaker')">
    <TiebreakerOrderList v-model="tiebreaker" />
  </AppCard>
</template>
