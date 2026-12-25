<script setup lang="ts">
/** The date and venue under a fixture row, when the calendar has them. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { MapPin } from "@lucide/vue"
import { AppIcon } from "@/components/ui"
import type { CalendarEntry } from "@/domain"
import { formatCalendarDate } from "@/modules/tournament/utils/calendarDate"

const props = defineProps<{ entry?: CalendarEntry }>()

const { locale } = useI18n()
const date = computed(() =>
  props.entry?.date ? formatCalendarDate(props.entry.date, locale.value) : ""
)
</script>

<template>
  <div v-if="entry && (entry.date || entry.venue)" class="fx-cal">
    <span v-if="date">{{ date }}</span>
    <span v-if="entry.venue" class="fx-cal-venue">
      <AppIcon :icon="MapPin" size="xs" />
      {{ entry.venue }}
    </span>
  </div>
</template>

<style scoped>
.fx-cal {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--sp-1) var(--sp-3);
  margin-top: -2px;
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
.fx-cal-venue {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
</style>
