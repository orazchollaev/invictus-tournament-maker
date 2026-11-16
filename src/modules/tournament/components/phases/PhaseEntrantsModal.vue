<script setup lang="ts">
/**
 * Picks the teams that join a phase directly, right before it starts.
 *
 * The graph fixed how many; this decides who. Any team not already in the
 * tournament can take a place. It opens on last time's pick when there is one
 * (a reset, or last season) and tops up with the strongest teams available, so
 * the usual case is a single tap on Start.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { AppButton, AppSheet } from "@/components/ui"
import type { Team } from "@/modules/teams/types"
import type { Tournament, TournamentPhase } from "@/modules/tournament/types"
import { TeamSelect } from "@/modules/players/components"
import { phaseEntrantCount, resolvePower, shuffle } from "@/engine"

const props = defineProps<{
  tournament: Tournament
  phase: TournamentPhase
  allTeams: Team[]
}>()

const emit = defineEmits<{ confirm: [teamIds: string[]]; close: [] }>()

const { t } = useI18n()
const sheetRef = ref<InstanceType<typeof AppSheet>>()

const count = computed(() => phaseEntrantCount(props.phase))

/** Everyone who could take a place: not playing in this tournament already. */
const pool = computed(() => {
  const inside = new Set(props.tournament.teamIds)
  return props.allTeams.filter((tm) => !inside.has(tm.id))
})

function strongest(exclude: Set<string>, n: number): string[] {
  return pool.value
    .filter((tm) => !exclude.has(tm.id))
    .sort((a, b) => resolvePower(b) - resolvePower(a))
    .slice(0, n)
    .map((tm) => tm.id)
}

/** Last pick first, where those teams are still free; the strongest fill the rest. */
function initialPicks(): string[] {
  const free = new Set(pool.value.map((tm) => tm.id))
  const kept = [...new Set(props.phase.entrantIds ?? [])]
    .filter((id) => free.has(id))
    .slice(0, count.value)
  return [...kept, ...strongest(new Set(kept), count.value - kept.length)]
}

const picks = ref<string[]>(initialPicks())

/** A slot's choices: the pool minus whatever the other slots already took. */
function optionsFor(slot: number): Team[] {
  const taken = new Set(picks.value.filter((_, i) => i !== slot))
  return pool.value.filter((tm) => !taken.has(tm.id))
}

function fillStrongest() {
  picks.value = strongest(new Set(), count.value)
}

function fillRandom() {
  picks.value = shuffle(pool.value.map((tm) => tm.id)).slice(0, count.value)
}

const complete = computed(
  () =>
    picks.value.length === count.value &&
    picks.value.every((id) => !!id) &&
    new Set(picks.value).size === picks.value.length
)

const placement = computed(() => props.phase.entrants?.placement ?? "top")

function confirm() {
  if (!complete.value) return
  const ids = [...picks.value]
  sheetRef.value?.close(() => emit("confirm", ids))
}
</script>

<template>
  <AppSheet
    ref="sheetRef"
    :title="t('tournament.phases.entrants.pickTitle', { phase: phase.name })"
    :subtitle="t('tournament.phases.entrants.pickSubtitle', { count })"
    max-height="min(86vh, 720px)"
    max-height-mobile="86vh"
    @close="emit('close')"
  >
    <div class="phase-sheet-body">
      <div class="form-card">
        <div class="phase-entrants-head">
          <span class="form-section-title">{{ t("tournament.phases.entrants.title") }}</span>
          <div class="phase-entrants-fill">
            <AppButton size="xs" variant="text" @click="fillStrongest">
              {{ t("promotion.strongest") }}
            </AppButton>
            <AppButton size="xs" variant="text" @click="fillRandom">
              {{ t("promotion.random") }}
            </AppButton>
          </div>
        </div>
        <div class="phase-entrants-picks">
          <TeamSelect
            v-for="slot in count"
            :key="slot"
            v-model="picks[slot - 1]"
            :teams="optionsFor(slot - 1)"
            :placeholder="t('promotion.pickTeam')"
          />
        </div>
        <p v-if="pool.length < count" class="phase-config-note">
          {{ t("tournament.phases.entrants.notEnough", { count, available: pool.length }) }}
        </p>
        <p class="phase-config-note">
          {{ t(`tournament.phases.entrants.placementHint.${placement}`) }}
        </p>
      </div>
    </div>

    <template #footer>
      <div class="phase-sheet-footer">
        <AppButton variant="filled" block :disabled="!complete" @click="confirm">
          {{ t("tournament.phases.entrants.start", { phase: phase.name }) }}
        </AppButton>
      </div>
    </template>
  </AppSheet>
</template>

<style scoped src="./phases.css"></style>
