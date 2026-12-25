<script setup lang="ts">
/** How the manager's tactics suit him against the other side's, and the rule behind it. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppChip } from "@/components/ui"
import { tacticalMatchup, type LiveTactics, type MatchupVerdict } from "@/engine"

const props = defineProps<{ mine: LiveTactics; theirs: LiveTactics }>()

const { t } = useI18n()

const VARIANT = { [-1]: "danger", 0: "neutral", 1: "success" } as const
/** The words the tactics fields themselves use. */
const LABEL = { shape: "coach.form.formation", style: "coach.form.style" } as const
const WORD = { [-1]: "bad", 0: "even", 1: "good" } as const

const rows = computed(() => {
  const matchup = tacticalMatchup(props.mine, props.theirs)
  return (["shape", "style"] as const).map((key) => {
    const verdict: MatchupVerdict = matchup[key]
    return {
      key,
      label: t(LABEL[key]),
      rule: t(`manager.matchup.${key}Rule`),
      verdict: t(`manager.matchup.${WORD[verdict]}`),
      variant: VARIANT[verdict],
    }
  })
})
</script>

<template>
  <dl class="mu">
    <div v-for="row in rows" :key="row.key" class="mu-row">
      <dt class="mu-label">{{ row.label }}</dt>
      <dd class="mu-verdict">
        <AppChip square size="xs" :variant="row.variant">{{ row.verdict }}</AppChip>
      </dd>
      <dd class="mu-rule">{{ row.rule }}</dd>
    </div>
  </dl>
</template>

<style scoped>
.mu {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  margin: 0;
}
.mu-row {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  gap: 2px var(--sp-2);
}
.mu-label {
  font-size: var(--fs-sm);
  font-weight: 600;
}
.mu-verdict {
  margin: 0;
}
.mu-rule {
  grid-column: 1 / -1;
  margin: 0;
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
</style>
