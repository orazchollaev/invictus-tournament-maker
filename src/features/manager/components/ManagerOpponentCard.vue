<script setup lang="ts">
/** The next opponent, before the match: how it plays, how it is doing, who to watch. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppCard, AppChip } from "@/shared/ui"
import type { LiveTactics, MatchEntry } from "@/domain"
import type { Team } from "@/domain/types/team"
import { usePlayersStore } from "@/data/players/store"
import type { Tournament } from "@/domain/types/tournament"
import { opponentReport } from "@/domain/manager/managerOpponent"
import ManagerMatchup from "@/features/match/components/ManagerMatchup.vue"

const props = defineProps<{
  tournament: Tournament
  fixture: MatchEntry
  opponent: Team
  /** The manager's own setup, to hold against the opponent's. */
  tactics: LiveTactics
}>()

const { t } = useI18n()
const players = usePlayersStore()

const report = computed(() =>
  opponentReport(props.tournament, props.fixture, props.opponent, players.byTeam(props.opponent.id))
)

const OUTCOME_VARIANT = { win: "success", draw: "neutral", loss: "danger" } as const
</script>

<template>
  <AppCard padding="md">
    <template #title>{{ t("manager.opponent.title", { name: opponent.name }) }}</template>
    <template #actions>
      <AppChip size="xs" square>
        {{ report.tactics.formation }} · {{ t(`coach.styles.${report.tactics.style}`) }}
      </AppChip>
    </template>

    <div class="mo">
      <div v-if="report.form.length" class="mo-row">
        <span class="mo-label">{{ t("teams.detail.recentForm") }}</span>
        <span class="mo-form">
          <AppChip
            v-for="(match, i) in report.form"
            :key="i"
            size="xs"
            square
            :variant="OUTCOME_VARIANT[match.outcome]"
          >
            {{ match.goalsFor }}–{{ match.goalsAgainst }}
          </AppChip>
        </span>
      </div>
      <div v-if="report.keyPlayer" class="mo-row">
        <span class="mo-label">{{ t("manager.opponent.keyPlayer") }}</span>
        <span class="mo-value">{{ report.keyPlayer.name }} · {{ report.keyPlayer.power }}</span>
      </div>
      <div v-if="report.missing.length" class="mo-row">
        <span class="mo-label">{{ t("manager.opponent.missing") }}</span>
        <span class="mo-value">{{ report.missing.map((p) => p.name).join(", ") }}</span>
      </div>
      <ManagerMatchup class="mo-matchup" :mine="tactics" :theirs="report.tactics" />
    </div>
  </AppCard>
</template>

<style scoped>
.mo {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.mo-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--sp-3);
}
.mo-label {
  flex-shrink: 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.mo-value {
  min-width: 0;
  text-align: end;
  font-size: var(--fs-sm);
}
.mo-form {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 4px;
}
.mo-matchup {
  padding-top: var(--sp-2);
  border-top: 1px solid var(--border-light);
}
</style>
