<script setup lang="ts">
/**
 * Opens the match report from wherever a played match is listed.
 *
 * The report used to live only behind the score modal's footer, which meant
 * you had to reopen a match you had just saved to discover it existed. This
 * is self-contained — it owns its own modal — so a fixture row, a group
 * table or a bracket card adds the entry point with one line and no state.
 *
 * Renders nothing at all for a match that has no report, so callers never
 * have to guard it themselves.
 */
import { ref } from "vue"
import { useI18n } from "vue-i18n"
import { ChartColumn } from "@lucide/vue"
import type { Team } from "@/modules/teams/types"
import type { MatchResult } from "@/modules/tournament/types"
import MatchStatsModal from "./MatchStatsModal.vue"

withDefaults(
  defineProps<{
    homeTeam: Team | null | undefined
    awayTeam: Team | null | undefined
    result: MatchResult | null | undefined
    subtitle?: string
    size?: "xs" | "sm"
  }>(),
  { size: "sm" }
)

const { t } = useI18n()
const open = ref(false)
</script>

<template>
  <button
    v-if="result?.stats"
    type="button"
    class="stats-btn"
    :class="`stats-btn--${size}`"
    :title="t('matchStats.title')"
    :aria-label="t('matchStats.title')"
    @click.stop="open = true"
  >
    <ChartColumn :size="size === 'xs' ? 15 : 16" />
  </button>

  <MatchStatsModal
    v-if="open && result"
    :home-team="homeTeam"
    :away-team="awayTeam"
    :result="result"
    :subtitle="subtitle"
    @close="open = false"
  />
</template>

<style scoped>
.stats-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  padding: 0;
  border-radius: var(--radius-sm);
  border: none;
  background: none;
  color: var(--text-muted);
  cursor: pointer;
  transition: color var(--dur-fast) var(--ease);
}

/* The icon is small; the area that takes the tap is not. */
.stats-btn {
  position: relative;
}
.stats-btn::after {
  content: "";
  position: absolute;
  inset: -10px;
}

.stats-btn--sm {
  width: 22px;
  height: 22px;
}
.stats-btn--xs {
  width: 18px;
  height: 18px;
}

.stats-btn:hover {
  background: none;
  color: var(--text);
  box-shadow: none;
}

.stats-btn:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

@media (prefers-reduced-motion: reduce) {
  .stats-btn {
    transition: none;
  }
}
</style>
