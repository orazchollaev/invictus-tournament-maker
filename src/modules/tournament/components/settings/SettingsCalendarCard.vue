<script setup lang="ts">
/**
 * The fixture calendar: a start date and the days between matchdays date
 * every match, and the host stadiums are handed out in turn. Applied on its
 * own button rather than the page's save bar, since it changes no results.
 */
import { computed, ref, watch } from "vue"
import { useI18n } from "vue-i18n"
import { CalendarDays } from "@lucide/vue"
import { AppButton, AppCard, AppField, AppIcon, AppNumberInput } from "@/components/ui"
import type { Tournament } from "@/modules/tournament/types"
import { useTournamentStore } from "@/modules/tournament/store"
import { DEFAULT_MATCHDAY_GAP } from "@/engine"

const props = defineProps<{ tournament: Tournament }>()

const { t } = useI18n()
const store = useTournamentStore()

const startDate = ref("")
const daysBetween = ref(DEFAULT_MATCHDAY_GAP)
const venuesText = ref("")

function load() {
  const s = props.tournament.schedule
  startDate.value = s?.startDate ?? ""
  daysBetween.value = s?.daysBetween ?? DEFAULT_MATCHDAY_GAP
  venuesText.value = (s?.venues ?? []).join("\n")
}
watch(() => props.tournament.schedule, load, { immediate: true })

const venues = computed(() =>
  venuesText.value
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean)
)

const changed = computed(() => {
  const s = props.tournament.schedule
  return (
    startDate.value !== (s?.startDate ?? "") ||
    daysBetween.value !== (s?.daysBetween ?? DEFAULT_MATCHDAY_GAP) ||
    venues.value.join("\n") !== (s?.venues ?? []).join("\n")
  )
})

function apply() {
  if (!startDate.value) return
  store.setSchedule(props.tournament.id, {
    startDate: startDate.value,
    daysBetween: daysBetween.value,
    venues: venues.value,
  })
}

function clear() {
  store.setSchedule(props.tournament.id, null)
}
</script>

<template>
  <AppCard padding="md">
    <template #title>
      <AppIcon :icon="CalendarDays" size="md" />
      {{ t("calendar.title") }}
    </template>

    <p class="cal-hint">{{ t("calendar.settingsHint") }}</p>

    <div class="form-stack">
      <AppField :label="t('calendar.startDate')" layout="split">
        <input v-model="startDate" type="date" class="cal-date" />
      </AppField>
      <AppField :label="t('calendar.daysBetween')" layout="split">
        <AppNumberInput v-model="daysBetween" :min="1" :max="60" size="sm" />
      </AppField>
      <AppField :label="t('calendar.venues')" :hint="t('calendar.venuesHint')" layout="stack">
        <textarea
          v-model="venuesText"
          class="cal-venues"
          rows="4"
          :placeholder="t('calendar.venuesPlaceholder')"
        />
      </AppField>
    </div>

    <div class="cal-actions">
      <AppButton v-if="tournament.schedule" size="sm" @click="clear">
        {{ t("calendar.clear") }}
      </AppButton>
      <AppButton variant="filled" size="sm" :disabled="!startDate || !changed" @click="apply">
        {{ t("calendar.apply") }}
      </AppButton>
    </div>
  </AppCard>
</template>

<style scoped>
.cal-hint {
  margin: 0 0 var(--sp-3);
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.cal-date {
  width: auto;
}
.cal-venues {
  width: 100%;
  resize: vertical;
  font: inherit;
}
.cal-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
}
</style>
