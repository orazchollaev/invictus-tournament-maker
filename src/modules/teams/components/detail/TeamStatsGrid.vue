<script setup lang="ts">
import { Trophy } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { AppSectionHeader } from "@/components/ui"

defineProps<{
  stats: {
    played: number
    wins: number
    draws: number
    losses: number
    gf: number
    ga: number
    winRate: number
  }
  titles: number
}>()

const { t } = useI18n()
</script>

<template>
  <div class="section">
    <AppSectionHeader :title="t('teams.detail.allStats')" />
    <div class="stats-grid">
      <div class="stat-cell">
        <span class="stat-value">{{ stats.played }}</span>
        <span class="stat-label">{{ t("teams.detail.played") }}</span>
      </div>
      <div class="stat-cell">
        <span class="stat-value stat-value--win">{{ stats.wins }}</span>
        <span class="stat-label">{{ t("teams.detail.wins") }}</span>
      </div>
      <div class="stat-cell">
        <span class="stat-value stat-value--draw">{{ stats.draws }}</span>
        <span class="stat-label">{{ t("teams.detail.draws") }}</span>
      </div>
      <div class="stat-cell">
        <span class="stat-value stat-value--loss">{{ stats.losses }}</span>
        <span class="stat-label">{{ t("teams.detail.losses") }}</span>
      </div>
      <div class="stat-cell">
        <span class="stat-value">{{ stats.winRate }}%</span>
        <span class="stat-label">{{ t("teams.detail.winRate") }}</span>
      </div>
      <div class="stat-cell">
        <span class="stat-value">{{ stats.gf }}</span>
        <span class="stat-label">{{ t("teams.detail.goalsFor") }}</span>
      </div>
      <div class="stat-cell">
        <span class="stat-value">{{ stats.ga }}</span>
        <span class="stat-label">{{ t("teams.detail.goalsAgainst") }}</span>
      </div>
      <div class="stat-cell">
        <span v-if="titles > 0" class="stat-value stat-value--trophy">
          <Trophy :size="16" />
          {{ titles }}
        </span>
        <span v-else class="stat-value">—</span>
        <span class="stat-label">{{ t("teams.detail.titles") }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stats-grid {
  display: flex;
  flex-wrap: wrap;
}

.stat-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--sp-3) var(--sp-5);
  border-inline-end: 1px solid var(--border-light);
  min-width: 80px;
}
.stat-cell:last-child {
  border-inline-end: none;
}

.stat-value {
  font-family: var(--font);
  font-size: var(--fs-xl);
  font-weight: 400;
  line-height: 1;
}
.stat-value--win {
  color: var(--success);
}
.stat-value--draw {
  color: var(--draw);
}
.stat-value--loss {
  color: var(--danger);
}
.stat-value--trophy {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
  font-size: var(--fs-lg);
}

.stat-label {
  margin-top: var(--sp-1);
  font-size: var(--fs-xs);
  color: var(--text-muted);
}

@media (max-width: 600px) {
  .stats-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .stat-cell {
    min-width: 0;
    padding: var(--sp-3) var(--sp-1);
    border: none;
  }
  .stat-label {
    text-align: center;
  }
}
</style>
