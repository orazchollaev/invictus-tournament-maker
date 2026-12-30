<script setup lang="ts" generic="K extends string">
/**
 * A tournament or one season of it, in the tournament's colour: what it is and
 * how far along, or who won.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { matchProgress } from "@/domain"
import type { Tournament } from "@/domain/types/tournament"
import { useTeamsStore } from "@/data/teams/store"
import { useTournamentStore } from "@/data/tournament/store"
import { useRawTournament } from "@/data/tournament/useRawTournament"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import { AppMenu, type AppMenuItem } from "@/shared/ui"
import { tournamentColorVars } from "@/shared/constants/tournamentColors"

const props = defineProps<{
  tour: Tournament
  title: string
  /** Opens the line under the title. */
  lead?: string
  compact: boolean
  menu: AppMenuItem<K>[]
}>()
const emit = defineEmits<{ open: []; select: [key: K] }>()

const { t } = useI18n()
const rawOf = useRawTournament()
const teamsStore = useTeamsStore()
const store = useTournamentStore()

const FORMAT_KEYS = {
  "group+bracket": "tournaments.format.groupsKo",
  league: "tournaments.format.league",
  swiss: "tournaments.format.swiss",
  custom: "tournaments.format.custom",
  bracket: "tournaments.format.bracket",
} as const

const meta = computed(() =>
  [
    props.lead,
    t(FORMAT_KEYS[props.tour.format] ?? FORMAT_KEYS.bracket),
    t("common.teams", { n: props.tour.teamIds.length }),
  ]
    .filter(Boolean)
    .join(" · ")
)
const champion = computed(() =>
  store.isTournamentFinished(props.tour.id)
    ? teamsStore.teams.find((team) => team.id === props.tour.winnerId)
    : undefined
)

const progress = computed(() => matchProgress(rawOf(props.tour)))
const colors = computed(() => tournamentColorVars(props.tour))
</script>

<template>
  <article class="tc" :class="{ 'tc--compact': compact }" :style="colors">
    <button type="button" class="tc-open" @click="emit('open')">
      <span class="tc-name">{{ title }}</span>
      <span class="tc-meta">{{ meta }}</span>
      <span class="tc-foot">
        <span v-if="champion" class="tc-champion">
          <TeamCrest :team="champion" :size="18" />
          <span class="tc-champion-name">{{ champion.name }}</span>
        </span>
        <template v-else>
          <span class="tc-bar" aria-hidden="true">
            <span :style="{ width: `${(100 * progress.played) / (progress.total || 1)}%` }" />
          </span>
          <span class="tc-count">{{ progress.played }} / {{ progress.total }}</span>
        </template>
      </span>
    </button>
    <div class="tc-menu">
      <AppMenu
        :items="menu"
        :label="t('tournament.header.more')"
        @select="emit('select', $event)"
      />
    </div>
  </article>
</template>

<style scoped>
.tc {
  position: relative;
  min-width: 0;
  border-radius: var(--radius-lg);
  background: var(--t-color);
  color: var(--t-ink);
}

.tc-open {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  gap: var(--sp-1);
  width: 100%;
  height: 100%;
  padding: var(--sp-3) var(--sp-4);
  border: 0;
  border-radius: inherit;
  background: none;
  color: inherit;
  text-align: start;
}
.tc-open:hover {
  background: color-mix(in srgb, var(--t-ink) 8%, transparent);
  color: inherit;
  box-shadow: none;
}
.tc-open:focus-visible {
  outline: 3px solid var(--t-accent);
  outline-offset: -5px;
  box-shadow: none;
}

.tc-name {
  padding-inline-end: 40px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-xl);
  font-weight: 800;
  line-height: 1.25;
}
.tc-meta {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-sm);
  font-weight: 500;
}

.tc-foot {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  min-height: 26px;
  margin-top: var(--sp-2);
}
.tc-bar {
  flex: 1;
  height: 6px;
  border-radius: 3px;
  overflow: hidden;
  background: color-mix(in srgb, var(--t-ink) 28%, transparent);
}
.tc-bar span {
  display: block;
  height: 100%;
  background: var(--t-accent);
}
.tc-count {
  font-size: var(--fs-sm);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.tc-champion {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  min-width: 0;
  padding: 4px var(--sp-2);
  border-radius: var(--radius);
  background: var(--t-accent);
  color: var(--t-accent-ink);
  font-size: var(--fs-sm);
  font-weight: 700;
}
.tc-champion-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tc-menu {
  position: absolute;
  top: var(--sp-1);
  inset-inline-end: var(--sp-1);
}
.tc-menu :deep(.btn) {
  border-color: transparent;
  background: transparent;
  box-shadow: none;
  color: inherit;
}

.tc--compact .tc-open {
  padding: var(--sp-3);
}
.tc--compact .tc-name {
  font-size: var(--fs-base);
}
.tc--compact .tc-meta {
  font-size: var(--fs-xs);
}
</style>
