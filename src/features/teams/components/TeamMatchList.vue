<script setup lang="ts">
/** A team's played matches, a card for each tournament it played them in. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppCard, AppSelect } from "@/shared/ui"
import { useEngineLabels } from "@/shared/composables/useEngineLabels"
import TeamCrest from "./TeamCrest.vue"
import type { Team } from "@/domain/types/team"
import { useTeamLookup } from "../composables/useTeamLookup"
import type { MatchRow } from "../composables/useTeamMatchHistory"

const props = defineProps<{
  matches: MatchRow[]
  teams: Team[]
  tournamentOptions: { key: string; label: string }[]
}>()

const selected = defineModel<string>("selected", { required: true })

const { t } = useI18n()
const { engineLabel } = useEngineLabels()
const { teamById, getTeamName } = useTeamLookup(() => props.teams)

const options = computed(() => [
  { value: "all", label: t("teams.detail.allTournaments") },
  ...props.tournamentOptions.map((opt) => ({ value: opt.key, label: opt.label })),
])

const groups = computed(() => {
  const byTournament = new Map<string, { title: string; matches: MatchRow[] }>()
  for (const m of props.matches) {
    const key = `${m.tournamentName}|${m.tournamentSeason}`
    const group = byTournament.get(key)
    if (group) group.matches.push(m)
    else
      byTournament.set(key, {
        title: `${m.tournamentName} S${m.tournamentSeason}`,
        matches: [m],
      })
  }
  return [...byTournament.values()]
})
</script>

<template>
  <div class="matches">
    <AppSelect v-if="tournamentOptions.length > 1" v-model="selected" pill :options="options" />

    <AppCard v-for="group in groups" :key="group.title" :title="group.title">
      <template #actions>
        <span class="count">
          {{ t("teams.detail.matchCount", { n: group.matches.length }) }}
        </span>
      </template>
      <div v-for="(m, i) in group.matches" :key="i" class="row">
        <span class="score" :class="m.outcome.toLowerCase()">
          <bdi>{{ m.goalsFor }}–{{ m.goalsAgainst }}</bdi>
          <small v-if="m.penGoalsFor !== null">
            <bdi>({{ m.penGoalsFor }}–{{ m.penGoalsAgainst }}p)</bdi>
          </small>
        </span>
        <TeamCrest v-if="teamById(m.opponentId)" :team="teamById(m.opponentId)!" :size="36" />
        <span class="text">
          <strong>{{ getTeamName(m.opponentId) }}</strong>
          <small>{{ engineLabel(m.round) }}</small>
        </span>
      </div>
    </AppCard>

    <AppCard v-if="!matches.length">
      <p class="empty-inline">
        {{
          selected === "all"
            ? t("teams.detail.noMatchesPlayed")
            : t("teams.detail.noMatchesTournament")
        }}
      </p>
    </AppCard>
  </div>
</template>

<style scoped src="./list-row.css"></style>
<style scoped>
.matches {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.count {
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
.score {
  display: grid;
  flex: none;
  place-items: center;
  align-content: center;
  width: 60px;
  height: 40px;
  border-radius: 10px;
  /* Mixed towards the text colour, so the light theme's white and the dark one's black both read. */
  background: color-mix(in srgb, var(--result) 78%, var(--text));
  color: var(--on-accent);
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
}
.score small {
  font-size: 11px;
  font-weight: 500;
}
.w {
  --result: var(--success);
}
.d {
  --result: var(--draw);
}
.l {
  --result: var(--danger);
}
</style>
