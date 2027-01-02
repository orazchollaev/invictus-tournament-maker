<script setup lang="ts">
/** A decided match between two colours: the winner's side is the wider one, the score sits on the seam. */
import { computed } from "vue"
import type { TeamLike } from "@/domain/types/team"
import { teamColorVars } from "@/shared/constants/tournamentColors"
import TeamCrest from "./TeamCrest.vue"

const props = defineProps<{
  winner: TeamLike
  loser: TeamLike
  /** "2–1", or "1–1 (p: 4–2)". */
  score: string
  label?: string
}>()

const parts = computed(() => {
  const [main, extra = ""] = props.score.split(" (")
  return { main, extra: extra.replace(")", "") }
})
</script>

<template>
  <div class="duel">
    <span class="side" :style="teamColorVars(winner)">
      <small>{{ label }}</small>
      <span class="who">
        <TeamCrest :team="winner" :size="44" />
        <strong>{{ winner.name }}</strong>
      </span>
    </span>
    <span class="side loser" :style="teamColorVars(loser)">
      <TeamCrest :team="loser" :size="28" />
      <strong>{{ loser.name }}</strong>
    </span>
    <span class="score">
      <bdi>{{ parts.main }}</bdi>
      <small v-if="parts.extra">{{ parts.extra }}</small>
    </span>
  </div>
</template>

<style scoped>
.duel {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
  border-radius: var(--radius-lg);
  /* Keeps two white teams visible on a light page. */
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--text) 10%, transparent);
  overflow: hidden;
}
.side {
  display: grid;
  align-content: space-between;
  gap: var(--sp-4);
  min-width: 0;
  min-height: 116px;
  padding: 14px;
  --crest-ring: var(--t-ink);
  background: var(--t-color);
  color: var(--t-ink);
}
small {
  font-size: var(--fs-sm);
  font-weight: 500;
}
strong {
  max-width: 100%;
  overflow: hidden;
  font-size: var(--fs-lg);
  letter-spacing: -0.02em;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.who {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding-inline-end: 26px;
}
.loser {
  justify-items: end;
}
.loser strong {
  font-size: var(--fs-base);
  font-weight: 600;
  letter-spacing: 0;
}
.score {
  position: absolute;
  top: 50%;
  inset-inline-start: 60%;
  display: grid;
  justify-items: center;
  padding: var(--sp-1-5) var(--sp-3);
  border-radius: var(--radius-pill);
  background: var(--surface);
  color: var(--text);
  font-size: 17px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.1;
  white-space: nowrap;
  transform: translate(-50%, -50%);
}
:dir(rtl) .score {
  transform: translate(50%, -50%);
}
.score small {
  font-size: 11px;
  color: var(--text-muted);
}
</style>
