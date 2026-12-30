<script setup lang="ts">
/** Picks the team for one side of the comparison. */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import { AppListItem, AppPowerBadge, AppSearchInput, AppSheet } from "@/shared/ui"
import type { Team } from "@/domain/types/team"

const props = defineProps<{ teams: Team[] }>()
const emit = defineEmits<{ close: []; pick: [teamId: string] }>()

const { t } = useI18n()
const sheet = ref<InstanceType<typeof AppSheet> | null>(null)
const query = ref("")

const visible = computed(() => {
  const q = query.value.trim().toLowerCase()
  return props.teams
    .filter((team) => team.name.toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name))
})
</script>

<template>
  <AppSheet ref="sheet" :title="t('teams.compare.pickTeam')" width="420px" @close="emit('close')">
    <div class="body">
      <AppSearchInput v-model="query" :placeholder="t('teams.searchPlaceholder')" class="search" />
      <div class="t-list-group list">
        <AppListItem
          v-for="team in visible"
          :key="team.id"
          :title="team.name"
          class="team"
          @open="sheet?.close(() => emit('pick', team.id))"
        >
          <template #lead><TeamCrest :team="team" :size="32" /></template>
          <template #trail><AppPowerBadge :value="team.power" :color="team.color" /></template>
        </AppListItem>
      </div>
      <p v-if="!visible.length" class="empty-inline">{{ t("teams.compare.noTeams") }}</p>
    </div>
  </AppSheet>
</template>

<style scoped>
/* A fixed height, so the sheet does not shrink under the finger as the search narrows. */
.body {
  display: flex;
  flex-direction: column;
  height: 70vh;
  min-height: 0;
}
.search {
  flex-shrink: 0;
  margin: var(--sp-3);
}
.list {
  overflow-y: auto;
  overscroll-behavior: contain;
}
/* A roster can run to hundreds of teams. */
.team {
  content-visibility: auto;
  contain-intrinsic-size: auto 49px;
}
</style>
