<script setup lang="ts">
import { computed } from "vue"
import { Trophy } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { AppCard } from "@/shared/ui"
import StandingsTable from "@/features/standings/components/StandingsTable.vue"
import type { AllTimeRow } from "../utils/types"

const props = defineProps<{ rows: AllTimeRow[] }>()

const { t } = useI18n()

const byId = computed(() => new Map(props.rows.map((row) => [row.teamId, row])))
const lines = computed(() =>
  props.rows.map((row, i) => ({ key: row.teamId, row, rank: i + 1, lead: i === 0 }))
)
</script>

<template>
  <AppCard>
    <StandingsTable :lines="lines" :team-of="(id) => byId.get(id)" still>
      <template #note="{ row }">
        <span v-if="byId.get(row.teamId)?.titles" class="titles">
          <Trophy :size="14" :aria-label="t('history.table.titles')" />
          {{ byId.get(row.teamId)?.titles }}
        </span>
      </template>
    </StandingsTable>
  </AppCard>
</template>

<style scoped>
.titles {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 3px;
  font-size: var(--fs-sm);
}
</style>
