<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppSubTabBar } from "@/components/ui"
import type { Team } from "@/modules/teams/types"
import type { Tournament } from "@/modules/tournament/types"
import GroupStage from "../group/GroupStage.vue"
import WildcardRankings from "../group/WildcardRankings.vue"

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
    <AppSubTabBar v-model="view" :options="options" />
  </div>
  <GroupStage v-if="!hasWildcards || view === 'groups'" :tournament="tournament" :teams="teams" />
  <WildcardRankings v-else :tournament="tournament" :teams="teams" />
</template>
