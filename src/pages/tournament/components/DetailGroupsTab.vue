<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppChips } from "@/shared/ui"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import GroupStage from "@/features/standings/components/GroupStage.vue"
import WildcardRankings from "@/features/standings/components/WildcardRankings.vue"

/** The group tables, and the race for the wildcard places when there are any. */
defineProps<{ tournament: Tournament; teams: Team[]; hasWildcards: boolean }>()

const view = defineModel<"groups" | "wildcards">("view", { required: true })

const { t } = useI18n()

const options = computed(() => [
  { value: "groups" as const, label: t("tournament.tabs.groups") },
  { value: "wildcards" as const, label: t("tournament.tabs.wildcards") },
])
</script>

<template>
  <div v-if="hasWildcards" class="subtab-row">
    <AppChips v-model="view" class="no-swipe" :options="options" />
  </div>
  <GroupStage v-if="!hasWildcards || view === 'groups'" :tournament="tournament" :teams="teams" />
  <WildcardRankings v-else :tournament="tournament" :teams="teams" />
</template>
