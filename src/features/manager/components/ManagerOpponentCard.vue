<script setup lang="ts">
/** The next opponent, before the match: how it plays, how it is doing, who to watch. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppCard, AppPowerBadge } from "@/shared/ui"
import type { LiveTactics, MatchEntry } from "@/domain"
import type { Team } from "@/domain/types/team"
import { usePlayersStore } from "@/data/players/store"
import type { Tournament } from "@/domain/types/tournament"
import { opponentReport } from "@/domain/manager/managerOpponent"
import PlayerAvatar from "@/features/players/components/PlayerAvatar.vue"
import FormBlocks from "@/features/teams/components/FormBlocks.vue"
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

const OUTCOME = { win: "W", draw: "D", loss: "L" } as const
const form = computed(() =>
  report.value.form.map((m) => ({
    outcome: OUTCOME[m.outcome],
    score: `${m.goalsFor}–${m.goalsAgainst}`,
  }))
)
</script>

<template>
  <AppCard padding="md" :title="t('manager.opponent.title', { name: opponent.name })">
    <template #actions>
      <span class="tactics">
        {{ report.tactics.formation }} · {{ t(`coach.styles.${report.tactics.style}`) }}
      </span>
    </template>

    <FormBlocks v-if="form.length" :items="form" />
    <div v-if="report.keyPlayer" class="row">
      <PlayerAvatar
        :name="report.keyPlayer.name"
        :number="report.keyPlayer.number"
        :image="report.keyPlayer.image"
        :face="report.keyPlayer.face"
        :color="opponent.color"
        :size="36"
      />
      <span class="text">
        <strong>{{ report.keyPlayer.name }}</strong>
        <small>{{ t("manager.opponent.keyPlayer") }}</small>
      </span>
      <AppPowerBadge :value="report.keyPlayer.power" :color="opponent.color" />
    </div>
    <div v-if="report.missing.length" class="row">
      <span class="text">
        <strong>{{ report.missing.map((p) => p.name).join(", ") }}</strong>
        <small>{{ t("manager.opponent.missing") }}</small>
      </span>
    </div>
    <ManagerMatchup class="matchup" :mine="tactics" :theirs="report.tactics" />
  </AppCard>
</template>

<style scoped>
.tactics {
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.row {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  min-height: 60px;
}
.row + .row {
  border-top: 1px solid var(--border-light);
}
.text {
  display: grid;
  flex: 1;
  min-width: 0;
}
.text strong {
  overflow-wrap: anywhere;
}
.text small {
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.matchup {
  padding-top: var(--sp-2);
  border-top: 1px solid var(--border-light);
}
</style>
