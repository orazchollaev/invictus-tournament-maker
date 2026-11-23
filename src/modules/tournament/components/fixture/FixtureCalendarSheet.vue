<script setup lang="ts">
/**
 * Every fixture by date, earliest first. Tapping one sets its own date and
 * venue; clearing them puts it back on the tournament schedule.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import { MapPin } from "@lucide/vue"
import { AppButton, AppField, AppIcon, AppSheet } from "@/components/ui"
import { TeamBadge } from "@/modules/teams/components"
import type { Team } from "@/modules/teams/types"
import type { Tournament } from "@/modules/tournament/types"
import { buildCalendar, calendarDays, type CalendarEntry } from "@/engine"
import { useTournamentStore } from "@/modules/tournament/store"
import { useEngineLabels } from "@/composables/useEngineLabels"
import { formatCalendarDate } from "@/modules/tournament/utils/calendarDate"

const props = defineProps<{ tournament: Tournament; teams: Team[] }>()
const emit = defineEmits<{ close: [] }>()

const { t, locale } = useI18n()
const router = useRouter()
const store = useTournamentStore()
const { engineLabel } = useEngineLabels()

const entries = computed(() => buildCalendar(props.tournament))
const days = computed(() => calendarDays(entries.value))
const undated = computed(() => entries.value.filter((e) => !e.date && e.homeId && e.awayId))

const teamById = (id: string | null) => (id ? props.teams.find((x) => x.id === id) : undefined)

function stageLabel(entry: CalendarEntry) {
  const name = entry.stage === "thirdPlace" ? t("rounds.thirdPlace") : engineLabel(entry.stage)
  return entry.leg === 2 ? `${name} · ${t("calendar.leg2")}` : name
}

const editing = ref<CalendarEntry | null>(null)
const editDate = ref("")
const editVenue = ref("")

function edit(entry: CalendarEntry) {
  if (entry.leg === 2) return
  editing.value = entry
  editDate.value = entry.date ?? ""
  editVenue.value = entry.venue ?? ""
}

function saveEdit() {
  if (!editing.value) return
  store.setMatchCalendar(
    props.tournament.id,
    editing.value.match.id,
    editDate.value || null,
    editVenue.value || null
  )
  editing.value = null
}

function resetEdit() {
  if (!editing.value) return
  store.setMatchCalendar(props.tournament.id, editing.value.match.id, null, null)
  editing.value = null
}

function openSettings() {
  emit("close")
  router.push(`/tournaments/${props.tournament.id}/settings`)
}
</script>

<template>
  <AppSheet :title="t('calendar.title')" width="480px" @close="emit('close')">
    <div class="cal-body">
      <div v-if="editing" class="cal-edit">
        <p class="cal-edit-title">
          {{ teamById(editing.homeId)?.name ?? "?" }} –
          {{ teamById(editing.awayId)?.name ?? "?" }}
        </p>
        <AppField :label="t('calendar.date')" layout="split">
          <input v-model="editDate" type="date" />
        </AppField>
        <AppField :label="t('calendar.venue')" layout="stack">
          <input v-model="editVenue" type="text" maxlength="80" />
        </AppField>
        <p class="cal-muted">{{ t("calendar.editHint") }}</p>
        <div class="cal-edit-actions">
          <AppButton size="sm" @click="resetEdit">{{ t("calendar.useSchedule") }}</AppButton>
          <AppButton size="sm" @click="editing = null">{{ t("common.cancel") }}</AppButton>
          <AppButton size="sm" variant="filled" @click="saveEdit">{{ t("common.save") }}</AppButton>
        </div>
      </div>

      <template v-else>
        <div v-if="!tournament.schedule" class="cal-empty">
          <p class="cal-muted">{{ t("calendar.noSchedule") }}</p>
          <AppButton size="sm" @click="openSettings">{{ t("calendar.setUp") }}</AppButton>
        </div>

        <section v-for="day in days" :key="day.date" class="cal-day">
          <h3 class="cal-day-title">{{ formatCalendarDate(day.date, locale) }}</h3>
          <button
            v-for="entry in day.entries"
            :key="`${entry.match.id}-${entry.leg}`"
            type="button"
            class="cal-row"
            :disabled="entry.leg === 2"
            @click="edit(entry)"
          >
            <span class="cal-stage">{{ stageLabel(entry) }}</span>
            <span class="cal-teams">
              <TeamBadge :team="teamById(entry.homeId)" :size="14" reverse class="cal-home" />
              <span class="cal-score">
                {{ entry.result ? `${entry.result.home} – ${entry.result.away}` : "vs" }}
              </span>
              <TeamBadge :team="teamById(entry.awayId)" :size="14" class="cal-away" />
            </span>
            <span v-if="entry.venue" class="cal-venue">
              <AppIcon :icon="MapPin" size="xs" />
              {{ entry.venue }}
            </span>
          </button>
        </section>

        <p v-if="tournament.schedule && undated.length" class="cal-muted">
          {{ t("calendar.undated", { n: undated.length }) }}
        </p>
        <p v-if="!days.length && tournament.schedule" class="cal-muted">
          {{ t("tournament.noFixtures") }}
        </p>
      </template>
    </div>
  </AppSheet>
</template>

<style scoped>
.cal-body {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
  padding: var(--sp-4);
}
.cal-muted {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.cal-empty {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--sp-2);
}
.cal-day {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}
.cal-day-title {
  margin: 0;
  font-size: var(--fs-xs);
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--text-muted);
}
.cal-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  padding: var(--sp-2);
  border: 1px solid var(--border-light);
  border-radius: var(--radius);
  background: var(--surface);
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}
.cal-row:disabled {
  cursor: default;
}
.cal-stage,
.cal-venue {
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
.cal-venue {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.cal-teams {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: var(--sp-2);
  font-size: var(--fs-sm);
  min-width: 0;
}
.cal-home {
  justify-self: end;
}
.cal-score {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.cal-edit {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
}
.cal-edit-title {
  margin: 0;
  font-weight: 700;
}
.cal-edit-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--sp-2);
}
</style>
