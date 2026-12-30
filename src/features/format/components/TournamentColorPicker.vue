<script setup lang="ts">
/** The tournament's two colours as one row; it opens the ready-made pairs and a free pick of each.
 * The `trigger` slot puts a button of the caller's in the row's place. */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { ChevronDown } from "@lucide/vue"
import { AppColorPicker, AppField, AppIcon, AppSheet } from "@/shared/ui"
import {
  storedColor,
  TOURNAMENT_COLORS,
  tournamentColor,
  tournamentColorVars,
  type TournamentColor,
} from "@/shared/constants/tournamentColors"

/** Shown in the preview. */
const props = defineProps<{ name?: string }>()
const model = defineModel<string>({ required: true })
const { t } = useI18n()
const open = ref(false)
const pair = computed(() => tournamentColor({ name: "", color: model.value }))
const vars = computed(() => tournamentColorVars({ name: "", color: model.value }))

const isPicked = (c: TournamentColor) => storedColor(c) === storedColor(pair.value)
const pick = (part: Partial<TournamentColor>) =>
  (model.value = storedColor({ ...pair.value, ...part }))
</script>

<template>
  <div class="row">
    <slot name="trigger" :open="() => (open = true)">
      <span class="label">{{ t("teams.form.color") }}</span>
      <button
        type="button"
        class="current"
        :style="vars"
        :aria-label="`${t('teams.form.color')}: ${pair.color}, ${pair.accent}`"
        aria-haspopup="dialog"
        @click="open = true"
      >
        <AppIcon :icon="ChevronDown" size="sm" />
      </button>
    </slot>

    <AppSheet v-if="open" :title="t('teams.form.color')" width="380px" @close="open = false">
      <div class="body">
        <div class="preview" :style="vars">
          <strong>{{ props.name?.trim() || t("tournaments.newBtn") }}</strong>
          <span class="bar"><i /></span>
        </div>
        <div class="colors">
          <button
            v-for="c in TOURNAMENT_COLORS"
            :key="c.color"
            type="button"
            class="color"
            :aria-label="`${c.color}, ${c.accent}`"
            :aria-pressed="isPicked(c)"
            :style="{ '--color': c.color, '--color-accent': c.accent }"
            @click="pick(c)"
          />
        </div>
        <div class="free">
          <AppField layout="stack" :label="t('teams.crest.colorField')">
            <AppColorPicker
              :model-value="pair.color"
              :presets="[]"
              @update:model-value="pick({ color: $event })"
            />
          </AppField>
          <AppField layout="stack" :label="t('teams.crest.colorPattern')">
            <AppColorPicker
              :model-value="pair.accent"
              :presets="[]"
              @update:model-value="pick({ accent: $event })"
            />
          </AppField>
        </div>
      </div>
    </AppSheet>
  </div>
</template>

<style scoped>
.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
}
.label {
  font-size: var(--fs-base);
  font-weight: 600;
}
.current {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: var(--control);
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: linear-gradient(var(--t-color) 80%, var(--t-accent) 80%);
  color: var(--t-ink);
}
.current:hover {
  background: linear-gradient(var(--t-color) 80%, var(--t-accent) 80%);
  color: var(--t-ink);
}

.body {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
  padding: var(--sp-4);
  padding-bottom: calc(var(--sp-4) + var(--safe-bottom));
}
.preview {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  padding: var(--sp-4);
  border-radius: var(--radius-lg);
  background: var(--t-color);
  color: var(--t-ink);
}
.preview strong {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 20px;
  font-weight: 800;
  letter-spacing: -0.02em;
}
.bar {
  height: 6px;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--t-ink) 20%, transparent);
}
.bar i {
  display: block;
  width: 60%;
  height: 100%;
  border-radius: inherit;
  background: var(--t-accent);
}
.colors {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: var(--sp-2);
}
.color,
.color:hover {
  height: 44px;
  padding: 0;
  border: 0;
  border-radius: var(--radius);
  background: linear-gradient(var(--color) 75%, var(--color-accent) 75%);
}
.color[aria-pressed="true"] {
  outline: 2px solid var(--text);
  outline-offset: 2px;
}
.current:focus-visible,
.color:focus-visible {
  box-shadow: var(--focus-ring);
}
.free {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--sp-3);
}
</style>
