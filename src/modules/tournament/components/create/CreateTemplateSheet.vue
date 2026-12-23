<script setup lang="ts">
/**
 * Format templates: famous competition shapes that fit any teams of the
 * right number, and the formats the user saved. Picking one loads it as a
 * custom format, which the Phases editor can then adjust like any other.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { Trash2, Users } from "@lucide/vue"
import { AppButton, AppField, AppIcon, AppSheet } from "@/components/ui"
import { showConfirm } from "@/composables/useDialog"
import { clonePhaseGraph, FORMAT_TEMPLATES, type PortableFormat } from "@/engine"
import { useSavedFormats } from "@/modules/tournament/composables/useSavedFormats"
import { useTemplatePhaseNames } from "@/modules/tournament/composables/useTemplatePhaseNames"
import type { SavedFormat } from "@/modules/tournament/services/savedFormats"

const props = defineProps<{
  /** The custom format on the page, when it is complete enough to keep. */
  current?: PortableFormat
}>()

const emit = defineEmits<{ close: []; apply: [format: PortableFormat] }>()

const { t } = useI18n()
const phaseNames = useTemplatePhaseNames()
const { formats, save, remove } = useSavedFormats()

const name = ref("")
/** Set to the saved name, so the button can say so until the name changes. */
const savedName = ref<string | null>(null)
const trimmed = computed(() => name.value.trim())
const justSaved = computed(() => !!trimmed.value && savedName.value === trimmed.value)

function apply(id: string) {
  const tpl = FORMAT_TEMPLATES.find((x) => x.id === id)
  if (tpl) emit("apply", tpl.build(phaseNames.value))
}

function applySaved(format: SavedFormat) {
  emit("apply", { teamCount: format.teamCount, ...clonePhaseGraph(format) })
}

async function saveCurrent() {
  const wanted = trimmed.value
  if (!props.current || !wanted || justSaved.value) return
  if (formats.value.some((f) => f.name === wanted)) {
    const replace = await showConfirm(t("templates.saved.replaceConfirm", { name: wanted }), {
      confirmLabel: t("templates.replace"),
    })
    if (!replace) return
  }
  if (await save(wanted, props.current)) savedName.value = wanted
}

async function removeSaved(format: SavedFormat) {
  const ok = await showConfirm(t("templates.saved.deleteConfirm", { name: format.name }), {
    confirmLabel: t("common.delete"),
    dangerous: true,
  })
  if (ok && (await remove(format.id)) && savedName.value === format.name) savedName.value = null
}
</script>

<template>
  <AppSheet :title="t('templates.title')" width="480px" @close="emit('close')">
    <div class="tpl-body">
      <template v-if="current || formats.length">
        <h3 class="tpl-head">{{ t("templates.saved.title") }}</h3>

        <form v-if="current" class="tpl-save" @submit.prevent="saveCurrent">
          <AppField layout="stack" :label="t('templates.saved.nameLabel')" class="tpl-save-name">
            <input
              v-model="name"
              class="tpl-save-input"
              maxlength="40"
              :placeholder="t('templates.saved.placeholder')"
            />
          </AppField>
          <AppButton type="submit" variant="filled" :disabled="!trimmed || justSaved">
            {{ justSaved ? t("templates.saved.done") : t("common.save") }}
          </AppButton>
        </form>

        <div v-for="f in formats" :key="f.id" class="tpl-saved">
          <button type="button" class="tpl-row" @click="applySaved(f)">
            <span class="tpl-row-head">
              <span class="tpl-name">{{ f.name }}</span>
              <span class="tpl-count">
                <AppIcon :icon="Users" size="xs" />
                {{ f.teamCount }}
              </span>
            </span>
            <span class="tpl-muted">{{ f.phases.map((p) => p.name).join(" · ") }}</span>
          </button>
          <AppButton
            variant="text"
            size="sm"
            icon-only
            :aria-label="`${t('common.delete')}: ${f.name}`"
            @click="removeSaved(f)"
          >
            <AppIcon :icon="Trash2" size="sm" />
          </AppButton>
        </div>

        <h3 class="tpl-head">{{ t("templates.builtIn") }}</h3>
      </template>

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
.tpl-head {
  margin: 0;
  font-size: var(--fs-sm);
  font-weight: 600;
  color: var(--text-muted);
}
.tpl-saved + .tpl-head,
.tpl-save + .tpl-head {
  margin-top: var(--sp-3);
}
.tpl-save-input {
  width: 100%;
}
.tpl-save {
  display: flex;
  align-items: flex-end;
  gap: var(--sp-2);
}
.tpl-save-name {
  flex: 1;
  min-width: 0;
}
.tpl-saved {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
}
.tpl-row {
  display: flex;
  flex-direction: column;
  align-items: stretch;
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
