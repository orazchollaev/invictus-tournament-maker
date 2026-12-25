<script setup lang="ts">
import { ref } from "vue"
import { useI18n } from "vue-i18n"
import { AppModal } from "@/shared/ui"
import type { Team } from "@/domain/types/team"
import PlayoffManualDraw from "./PlayoffManualDraw.vue"
import type { Qualifier } from "../utils/types"

/** The knockout drawn by hand from the teams that reached it. */
defineProps<{ qualifiers: Qualifier[]; teams: Team[] }>()

const emit = defineEmits<{ confirm: [orderedIds: string[]]; close: [] }>()

const { t } = useI18n()
const modal = ref<InstanceType<typeof AppModal> | null>(null)
</script>

<template>
  <AppModal
    ref="modal"
    :title="t('leaguePlayoff.playoffDrawTitle')"
    width="min(680px, calc(100vw - 32px))"
    @close="emit('close')"
  >
    <PlayoffManualDraw
      :qualifiers="qualifiers"
      :teams="teams"
      @confirm="(ids: string[]) => modal?.close(() => emit('confirm', ids))"
      @cancel="modal?.close()"
    />
  </AppModal>
</template>
