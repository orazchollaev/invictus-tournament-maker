<script setup lang="ts">
/**
 * The whole tournament on one image: the champion, every table and every
 * knockout round in the order they were played, and the top scorers. Drawn
 * off-screen at a fixed width and captured by TournamentPosterExport.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { Trophy } from "@lucide/vue"
import { AppIcon } from "@/components/ui"
import type { Team } from "@/modules/teams/types"
import type { Tournament } from "@/modules/tournament/types"
import { TeamCrest } from "@/modules/teams/components"
import { useEngineLabels } from "@/composables/useEngineLabels"
import { useTournamentPlayerStats } from "@/modules/tournament/composables/useTournamentPlayerStats"
import { buildPosterSections } from "@/modules/tournament/utils/posterSections"
import PosterTable from "./PosterTable.vue"
import PosterRoundList from "./PosterRoundList.vue"
import PosterBrand from "./PosterBrand.vue"

const props = defineProps<{
  tournament: Tournament
  teams: Team[]
  /** Story (9:16) cut: only the deciding section, so it still reads once scaled to fit. */
  story?: boolean
}>()

const { t, locale } = useI18n()
const { engineLabel } = useEngineLabels()

/** Scorers listed at the foot of the poster. */
const TOP_SCORERS = 5

const teamsById = computed(() => new Map(props.teams.map((team) => [team.id, team])))
const teamById = (id: string) => teamsById.value.get(id)

const champion = computed(() =>
  props.tournament.winnerId ? teamById(props.tournament.winnerId) : undefined
)

const allSections = computed(() =>
  buildPosterSections(props.tournament, {
    groups: t("tournament.tabs.groups"),
    league: t("tournament.tabs.league"),
    swiss: t("tournament.tabs.swissPhase"),
    bracket: t("tournament.tabs.bracket"),
    playoff: t("tournament.tabs.playoff"),
    thirdPlace: t("rounds.thirdPlace"),
  })
)
const sections = computed(() => (props.story ? allSections.value.slice(-1) : allSections.value))

const { topScorers } = useTournamentPlayerStats(() => props.tournament)
const scorers = computed(() =>
  topScorers.value.filter((row) => row.goals > 0).slice(0, TOP_SCORERS)
)

const subtitle = computed(() =>
  [
    t("tournament.header.season", { n: props.tournament.season }),
    t("tournament.header.teams", { n: props.tournament.teamIds.length }),
  ].join(" · ")
)
</script>

<template>
  <article class="poster">
    <header class="poster-head">
      <h1 class="poster-name">{{ tournament.name }}</h1>
      <p class="poster-meta">{{ subtitle }}</p>
    </header>

    <section v-if="champion" class="poster-champion">
      <TeamCrest :team="champion" :size="72" />
      <div class="poster-champion-text">
        <span class="poster-champion-label">
          <AppIcon :icon="Trophy" size="sm" />
          {{ t("tournament.champion") }}
        </span>
        <span class="poster-champion-name">{{ champion.name }}</span>
      </div>
    </section>

    <section v-for="(section, i) in sections" :key="i" class="poster-section">
      <h2 class="poster-title">{{ engineLabel(section.title) }}</h2>

      <PosterTable v-if="section.kind === 'table'" :rows="section.rows" :team-by-id="teamById" />

      <div v-else-if="section.kind === 'groups'" class="poster-groups">
        <div v-for="group in section.groups" :key="group.name">
          <h3 class="poster-subtitle">{{ engineLabel(group.name) }}</h3>
          <PosterTable :rows="group.rows" :team-by-id="teamById" compact />
        </div>
      </div>

      <template v-else>
        <PosterRoundList
          v-for="round in section.rounds"
          :key="round.name"
          :round="round"
          :title="engineLabel(round.name)"
          :team-by-id="teamById"
        />
      </template>
    </section>

    <section v-if="scorers.length" class="poster-section">
      <h2 class="poster-title">{{ t("playerStats.scorers") }}</h2>
      <ol class="poster-scorers">
        <li v-for="row in scorers" :key="row.playerId" class="poster-scorer">
          <span class="poster-team">
            <TeamCrest v-if="teamById(row.teamId)" :team="teamById(row.teamId)!" :size="22" />
            <span class="poster-team-name">{{ row.name }}</span>
          </span>
          <span class="poster-goals">{{ row.goals }}</span>
        </li>
      </ol>
    </section>

    <footer class="poster-foot">
      <PosterBrand />
      <span>{{ new Date().toLocaleDateString(locale) }}</span>
    </footer>
  </article>
</template>

<style scoped src="./poster.css"></style>
<style scoped>
.poster {
  box-sizing: border-box;
  width: 1080px;
  padding: 48px;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font);
}

.poster-head {
  padding-bottom: 24px;
  border-bottom: 4px solid var(--accent);
}
.poster-name {
  margin: 0;
  font-size: 44px;
  font-weight: 800;
  line-height: 1.1;
}
.poster-meta {
  margin: 8px 0 0;
  font-size: 18px;
  color: var(--text-muted);
}

.poster-champion {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-top: 28px;
  padding: 20px 24px;
  border: 1px solid var(--gold);
  border-radius: var(--radius-lg);
  background: var(--gold-faint);
}
.poster-champion-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.poster-champion-label {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--gold-text);
}
.poster-champion-name {
  font-size: 34px;
  font-weight: 800;
}

.poster-section {
  margin-top: 32px;
  padding: 20px 24px 24px;
  border: 1px solid var(--border-light);
  border-radius: var(--radius-lg);
  background: var(--surface);
}
.poster-title {
  margin: 0 0 14px;
  font-size: 24px;
  font-weight: 800;
}

.poster-groups {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 24px 32px;
}

.poster-scorers {
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 17px;
}
.poster-scorer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 7px 0;
}
.poster-scorer + .poster-scorer {
  border-top: 1px solid var(--border-light);
}
.poster-goals {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.poster-foot {
  display: flex;
  justify-content: space-between;
  margin-top: 32px;
  font-size: 14px;
  color: var(--text-muted);
}
</style>
