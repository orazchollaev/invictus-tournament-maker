<script setup lang="ts">
/**
 * The tiebreaker as an ordered list: points are fixed on top, then each
 * criterion in the order it decides, movable and removable, with the unused
 * ones offered underneath. Shared by the tournament config sheets and the
 * app-wide default in Settings.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { ArrowDown, ArrowUp, Plus, X } from "@lucide/vue"
import { AppButton, AppIcon } from "@/components/ui"
import { TIEBREAKER_CRITERIA } from "@/engine"
import type { Tiebreaker, TiebreakerCriterion } from "@/modules/tournament/types"

const order = defineModel<Tiebreaker>({ required: true })

const { t } = useI18n()

const unused = computed(() => TIEBREAKER_CRITERIA.filter((c) => !order.value.includes(c)))

const label = (c: TiebreakerCriterion) => t(`tournament.settingsPage.tiebreaker.criteria.${c}`)

function move(i: number, by: -1 | 1) {
  const next = [...order.value]
  const j = i + by
  if (j < 0 || j >= next.length) return
  ;[next[i], next[j]] = [next[j], next[i]]
  order.value = next
}

function remove(i: number) {
  order.value = order.value.filter((_, k) => k !== i)
}

function add(c: TiebreakerCriterion) {
  order.value = [...order.value, c]
}
</script>

<template>
  <div class="tb">
    <ol class="tb-list">
      <li class="tb-row tb-row--fixed">
        <span class="tb-num">1</span>
        <span class="tb-name">{{ t("tournament.settingsPage.tiebreaker.criteria.points") }}</span>
      </li>
      <li v-for="(c, i) in order" :key="c" class="tb-row">
        <span class="tb-num">{{ i + 2 }}</span>
        <span class="tb-name">{{ label(c) }}</span>
        <AppButton
          variant="text"
          size="xs"
          icon-only
          :disabled="i === 0"
          :aria-label="t('tournament.settingsPage.tiebreaker.moveUp')"
          @click="move(i, -1)"
        >
          <AppIcon :icon="ArrowUp" size="sm" />
        </AppButton>
        <AppButton
          variant="text"
          size="xs"
          icon-only
          :disabled="i === order.length - 1"
          :aria-label="t('tournament.settingsPage.tiebreaker.moveDown')"
          @click="move(i, 1)"
        >
          <AppIcon :icon="ArrowDown" size="sm" />
        </AppButton>
        <AppButton
          variant="text"
          size="xs"
          icon-only
          :aria-label="t('tournament.settingsPage.tiebreaker.remove')"
          @click="remove(i)"
        >
          <AppIcon :icon="X" size="sm" />
        </AppButton>
      </li>
    </ol>
    <div v-if="unused.length" class="tb-add">
      <AppButton v-for="c in unused" :key="c" size="xs" pill @click="add(c)">
        <AppIcon :icon="Plus" size="xs" />
        {{ label(c) }}
      </AppButton>
    </div>
    <p class="tb-hint">{{ t("tournament.settingsPage.tiebreaker.hint") }}</p>
  </div>
</template>

<style scoped>
.tb {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}
.tb-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}
.tb-row {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-1) var(--sp-2);
  border-radius: var(--radius-sm);
  background: var(--surface-2);
}
.tb-row--fixed {
  opacity: 0.7;
  min-height: 32px;
}
.tb-num {
  width: 1.5em;
  text-align: center;
  font-size: var(--fs-xs);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
.tb-name {
  flex: 1;
  font-size: var(--fs-sm);
}
.tb-add {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-1);
}
.tb-hint {
  margin: 0;
  font-size: var(--fs-xs);
  color: var(--text-muted);
}
</style>
