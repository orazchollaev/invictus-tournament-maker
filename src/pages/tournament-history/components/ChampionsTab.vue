<script setup lang="ts">
import { computed } from "vue"
import { useRouter } from "vue-router"
import { Trophy } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { AppCard } from "@/shared/ui"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import TeamPodium from "@/features/teams/components/TeamPodium.vue"
import type { ChampEntry } from "../utils/types"

const props = defineProps<{ champions: ChampEntry[]; finalsLabel?: string }>()

const { t } = useI18n()
const router = useRouter()

const PODIUM = 3

const sub = (entry: ChampEntry) =>
  `${props.finalsLabel ?? t("history.table.finals")}: ${entry.finals}`

const podium = computed(() =>
  props.champions.slice(0, PODIUM).map((entry) => ({
    key: entry.teamId,
    team: entry,
    value: entry.wins,
    sub: sub(entry),
  }))
)
</script>

<template>
  <div class="stack">
    <TeamPodium :items="podium" @pick="(id) => router.push(`/teams/${id}`)">
      <template #value="{ item }">
        <Trophy :size="18" :aria-label="t('history.table.titles')" />
        {{ item.value }}
      </template>
    </TeamPodium>
    <AppCard v-if="champions.length > PODIUM">
      <RouterLink
        v-for="(entry, i) in champions.slice(PODIUM)"
        :key="entry.teamId"
        class="row"
        :to="`/teams/${entry.teamId}`"
      >
        <span class="rank">{{ i + PODIUM + 1 }}</span>
        <TeamCrest :team="entry" :size="36" />
        <span class="text">
          <strong>{{ entry.name }}</strong>
          <small>{{ sub(entry) }}</small>
        </span>
        <span class="value" :class="{ none: !entry.wins }">
          <Trophy v-if="entry.wins" :size="18" :aria-label="t('history.table.titles')" />
          {{ entry.wins }}
        </span>
      </RouterLink>
    </AppCard>
  </div>
</template>

<style scoped src="@/features/teams/components/list-row.css"></style>
<style scoped>
.stack {
  display: grid;
  gap: var(--sp-2);
}
.none {
  color: var(--text-muted);
}
</style>
