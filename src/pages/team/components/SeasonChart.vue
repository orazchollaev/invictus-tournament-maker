<script setup lang="ts">
/** Each season's results as one bar, its name and win rate above it. */
import { useI18n } from "vue-i18n"
import WdlBar from "@/features/teams/components/WdlBar.vue"

export interface SeasonStat {
  label: string
  wins: number
  draws: number
  losses: number
}

defineProps<{ stats: SeasonStat[] }>()

const { t } = useI18n()

const counts = (s: SeasonStat) =>
  [
    `${s.wins} ${t("participants.wins")}`,
    `${s.draws} ${t("participants.draws")}`,
    `${s.losses} ${t("participants.losses")}`,
  ].join(" · ")
</script>

<template>
  <div>
    <div v-for="s in stats" :key="s.label" class="season">
      <p>
        <strong>{{ s.label }}</strong>
        <span>{{ counts(s) }}</span>
      </p>
      <WdlBar bare :wins="s.wins" :draws="s.draws" :losses="s.losses" />
    </div>
  </div>
</template>

<style scoped>
.season {
  display: grid;
  gap: var(--sp-2);
  padding: 10px var(--card-x) var(--sp-3);
}
.season + .season {
  border-top: 1px solid var(--border-light);
}
p {
  display: flex;
  justify-content: space-between;
  gap: var(--sp-3);
  margin: 0;
  font-size: var(--fs-base);
}
strong {
  min-width: 0;
  overflow: hidden;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
span {
  flex: none;
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
