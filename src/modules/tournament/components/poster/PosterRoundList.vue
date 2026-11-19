<script setup lang="ts">
import { useI18n } from "vue-i18n"
import type { Team } from "@/modules/teams/types"
import { TeamCrest } from "@/modules/teams/components"
import type { PosterMatch, PosterRound } from "@/modules/tournament/utils/posterSections"

defineProps<{
  round: PosterRound
  /** The round's name in the active language. */
  title: string
  teamById: (id: string) => Team | undefined
}>()

const { t } = useI18n()

/** The big number: the score, or the aggregate of a two-legged tie. */
function mainScore(m: PosterMatch): string {
  const played = m.legs.filter((leg) => leg !== null)
  if (!played.length) return "–"
  const home = played.reduce((n, leg) => n + leg!.home, 0)
  const away = played.reduce((n, leg) => n + leg!.away, 0)
  return `${home}–${away}`
}

/** The small print under it: each leg of a two-legged tie, and the shootout. */
function detail(m: PosterMatch): string {
  const parts: string[] = []
  if (m.legs.length > 1) {
    parts.push(m.legs.map((leg) => (leg ? `${leg.home}–${leg.away}` : "–")).join(" · "))
  }
  if (m.pens) parts.push(`${m.pens.home}–${m.pens.away} ${t("matchStats.events.penShort")}`)
  return parts.join("  ")
}

function sideClass(m: PosterMatch, teamId: string) {
  if (!m.winnerId) return ""
  return m.winnerId === teamId ? "is-winner" : "is-loser"
}
</script>

<template>
  <div class="pr">
    <h3 class="poster-subtitle">{{ title }}</h3>
    <div class="pr-grid" :class="{ 'pr-grid--single': round.matches.length === 1 }">
      <div v-for="(m, i) in round.matches" :key="i" class="pr-match">
        <span class="pr-side pr-home" :class="sideClass(m, m.homeId)">
          <span class="poster-team-name">{{ teamById(m.homeId)?.name ?? "?" }}</span>
          <TeamCrest v-if="teamById(m.homeId)" :team="teamById(m.homeId)!" :size="22" />
        </span>
        <span class="pr-score">
          <span class="pr-main">{{ mainScore(m) }}</span>
          <span v-if="detail(m)" class="pr-detail">{{ detail(m) }}</span>
        </span>
        <span class="pr-side pr-away" :class="sideClass(m, m.awayId)">
          <TeamCrest v-if="teamById(m.awayId)" :team="teamById(m.awayId)!" :size="22" />
          <span class="poster-team-name">{{ teamById(m.awayId)?.name ?? "?" }}</span>
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped src="./poster.css"></style>
<style scoped>
.pr + .pr {
  margin-top: 18px;
}
.pr-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 24px;
}
.pr-grid--single {
  grid-template-columns: minmax(0, 560px);
  justify-content: center;
}
.pr-match {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--radius);
  background: var(--surface-2);
  font-size: 16px;
}
.pr-side {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.pr-home {
  justify-content: flex-end;
  text-align: right;
}
.is-winner {
  font-weight: 700;
}
.is-loser {
  color: var(--text-muted);
}
.pr-score {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 64px;
}
.pr-main {
  font-size: 18px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.pr-detail {
  font-size: 12px;
  color: var(--text-muted);
  white-space: nowrap;
}
</style>
