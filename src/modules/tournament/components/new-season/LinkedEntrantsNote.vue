<script setup lang="ts">
/**
 * Who the linked competitions bring into next season, by source: the teams,
 * the season they come from, and a warning when the source has a newer season
 * still running — the finished one before it is what gets used, which is easy
 * to miss when the new season is started early.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { TriangleAlert } from "@lucide/vue"
import { AppIcon } from "@/components/ui"
import type { Tournament } from "@/modules/tournament/types"
import type { Team } from "@/modules/teams/types"
import { linkIntakes } from "@/engine"
import { useTournamentStore } from "@/modules/tournament/store"

const props = defineProps<{ tournament: Tournament; teams: Team[] }>()

const { t } = useI18n()
const store = useTournamentStore()

const intakes = computed(() =>
  linkIntakes(
    props.tournament.links ?? [],
    store.tournaments.filter((x) => x.name !== props.tournament.name)
  )
)
const total = computed(() => new Set(intakes.value.flatMap((i) => i.teamIds)).size)

function names(ids: string[]) {
  return ids.map((id) => props.teams.find((tm) => tm.id === id)?.name ?? id).join(", ")
}
</script>

<template>
  <div v-if="intakes.length" class="len">
    <p class="len-lead">{{ t("links.newSeasonNote", { n: total }) }}</p>
    <div v-for="intake in intakes" :key="intake.source" class="len-source">
      <div class="len-title">
        {{
          intake.season
            ? t("links.intake", { name: intake.source, n: intake.season })
            : `${intake.source} · ${t("links.noFinished")}`
        }}
      </div>
      <div v-if="intake.teamIds.length" class="len-teams">{{ names(intake.teamIds) }}</div>
      <p v-if="intake.unfinishedSeason && intake.season" class="len-warn">
        <AppIcon :icon="TriangleAlert" size="xs" />
        {{
          t("links.unfinished", {
            name: intake.source,
            n: intake.unfinishedSeason,
            last: intake.season,
          })
        }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.len {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  font-size: var(--fs-sm);
}

.len-lead {
  margin: 0;
  color: var(--text-muted);
}

.len-source {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--sp-2) var(--sp-3);
  border: 1px solid var(--border-light);
  border-radius: var(--radius-sm);
}

.len-title {
  font-weight: 600;
}

.len-teams {
  color: var(--text-muted);
}

.len-warn {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  margin: 0;
  color: var(--warning);
}
</style>
