<script setup lang="ts">
/**
 * Format templates: famous competition shapes that fit any teams of the
 * right number. Picking one loads it as a custom format, which the Phases
 * editor can then adjust like any other.
 */
import { useI18n } from "vue-i18n"
import { Users } from "@lucide/vue"
import { AppIcon, AppSheet } from "@/components/ui"
import { FORMAT_TEMPLATES, type PortableFormat } from "@/engine"
import { useTemplatePhaseNames } from "@/modules/tournament/composables/useTemplatePhaseNames"

const emit = defineEmits<{ close: []; apply: [format: PortableFormat] }>()

const { t } = useI18n()
const phaseNames = useTemplatePhaseNames()

function apply(id: string) {
  const tpl = FORMAT_TEMPLATES.find((x) => x.id === id)
  if (tpl) emit("apply", tpl.build(phaseNames.value))
}
</script>

<template>
  <AppSheet :title="t('templates.title')" width="480px" @close="emit('close')">
    <div class="tpl-body">
      <p class="tpl-muted">{{ t("templates.hint") }}</p>
      <button
        v-for="tpl in FORMAT_TEMPLATES"
        :key="tpl.id"
        type="button"
        class="tpl-row"
        @click="apply(tpl.id)"
      >
        <span class="tpl-row-head">
          <span class="tpl-name">{{ t(`templates.items.${tpl.id}.name`) }}</span>
          <span class="tpl-count">
            <AppIcon :icon="Users" size="xs" />
            {{ tpl.teamCount }}
          </span>
        </span>
        <span class="tpl-muted">{{ t(`templates.items.${tpl.id}.desc`) }}</span>
      </button>
    </div>
  </AppSheet>
</template>

<style scoped>
.tpl-body {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  padding: var(--sp-4);
}
.tpl-muted {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.tpl-row {
  display: flex;
  flex-direction: column;
  gap: 2px;
  width: 100%;
  padding: var(--sp-2) var(--sp-3);
  border: 1px solid var(--border-light);
  border-radius: var(--radius);
  background: var(--surface);
  color: inherit;
  font: inherit;
  text-align: start;
  cursor: pointer;
}
.tpl-row:hover {
  border-color: var(--accent);
}
.tpl-row-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
}
.tpl-name {
  font-weight: 700;
}
.tpl-count {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: var(--fs-xs);
  color: var(--text-muted);
  font-variant-numeric: tabular-nums;
}
</style>
