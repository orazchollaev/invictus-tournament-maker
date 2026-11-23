<script setup lang="ts">
/**
 * Draw rules by team category, for the create page and the settings page:
 * a cap on how many teams sharing a value may land in one group (with a limit
 * of its own per value), and keeping a category apart in the first knockout
 * round. Warns up front when the field cannot be drawn under the caps — the
 * draw then goes ahead without them and says so.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { TriangleAlert } from "@lucide/vue"
import {
  AppButton,
  AppCard,
  AppField,
  AppIcon,
  AppModal,
  AppNumberInput,
  AppSelect,
  AppStepper,
  AppToggle,
} from "@/components/ui"
import { groupRulesFeasible, type DrawRules } from "@/engine"
import type { Team } from "@/modules/teams/types"
import { useTeamsStore } from "@/modules/teams/store"

const props = defineProps<{
  rules: DrawRules | null
  /** The field the rules will draw. */
  teams: Team[]
  /** Groups in the draw, when there is a group stage — shows the per-group caps. */
  groupCount?: number
  /** A knockout follows — shows the first-round option. */
  hasKnockout: boolean
  seeded?: boolean
}>()

const emit = defineEmits<{ save: [DrawRules | null]; close: [] }>()

const { t } = useI18n()
const teamsStore = useTeamsStore()

const modalRef = ref<InstanceType<typeof AppModal>>()
const enabled = ref(!!props.rules)
const categoryKey = ref(props.rules?.categoryKey ?? teamsStore.categoryKeys[0] ?? "")
const maxPerGroup = ref(props.rules?.maxPerGroup ?? 1)
const limits = ref<Record<string, number>>({ ...(props.rules?.limits ?? {}) })
const separateFirstRound = ref(props.rules?.separateFirstRound ?? !props.groupCount)

const keyOptions = computed(() => teamsStore.categoryKeys.map((k) => ({ value: k, label: k })))

/** Every value of the chosen category in this field, most common first. */
const values = computed(() => {
  const count = new Map<string, number>()
  for (const tm of props.teams) {
    const v = tm.categories?.[categoryKey.value]
    if (v) count.set(v, (count.get(v) ?? 0) + 1)
  }
  return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
})

function limitOf(value: string): number {
  return limits.value[value] ?? maxPerGroup.value
}
function setLimit(value: string, n: number) {
  limits.value = { ...limits.value, [value]: n }
}

const built = computed<DrawRules | null>(() => {
  if (!enabled.value || !categoryKey.value) return null
  const own = Object.fromEntries(
    values.value
      .map(([v]) => [v, limitOf(v)] as const)
      .filter(([, n]) => props.groupCount && n !== maxPerGroup.value)
  )
  return {
    categoryKey: categoryKey.value,
    maxPerGroup: maxPerGroup.value,
    ...(Object.keys(own).length ? { limits: own } : {}),
    ...(props.hasKnockout && separateFirstRound.value ? { separateFirstRound: true } : {}),
  }
})

const feasible = computed(() => {
  const rules = built.value
  if (!rules || !props.groupCount) return true
  return groupRulesFeasible(
    props.teams.map((tm) => tm.id),
    props.groupCount,
    rules,
    props.teams,
    !!props.seeded
  )
})

function handleSave() {
  emit("save", built.value)
  modalRef.value?.close()
}
</script>

<template>
  <AppModal ref="modalRef" :title="t('drawRules.title')" width="420px" @close="emit('close')">
    <div class="form-stack">
      <AppCard variant="outlined" padding="md">
        <div class="form-option form-option--clickable" @click="enabled = !enabled">
          <div class="form-option-text">
            <span class="form-option-label">{{ t("drawRules.enable") }}</span>
            <span class="form-option-hint">{{ t("drawRules.hint") }}</span>
          </div>
          <AppToggle v-model="enabled" :aria-label="t('drawRules.enable')" @click.stop />
        </div>
      </AppCard>

      <template v-if="enabled">
        <AppCard v-if="!keyOptions.length" variant="outlined" padding="md">
          <p class="dr-note">{{ t("drawRules.noCategories") }}</p>
        </AppCard>

        <template v-else>
          <AppCard variant="outlined" padding="md">
            <AppField layout="split" :label="t('drawRules.category')">
              <AppSelect v-model="categoryKey" :options="keyOptions" size="sm" />
            </AppField>
          </AppCard>

          <AppCard
            v-if="groupCount"
            variant="outlined"
            padding="md"
            :title="t('drawRules.perGroup')"
          >
            <AppStepper
              v-model="maxPerGroup"
              :label="t('drawRules.maxPerGroup')"
              :min="1"
              :max="8"
              :hint="t('drawRules.maxPerGroupHint')"
            />
            <div v-if="values.length" class="dr-values">
              <div v-for="[value, n] in values" :key="value" class="dr-value">
                <span class="dr-value-name">
                  <bdi>{{ value }}</bdi>
                  <span class="dr-value-count">{{ t("common.teams", { n }) }}</span>
                </span>
                <AppNumberInput
                  :model-value="limitOf(value)"
                  :min="1"
                  :max="8"
                  size="sm"
                  @update:model-value="(v: number) => setLimit(value, v)"
                />
              </div>
            </div>
            <p v-else class="dr-note">{{ t("drawRules.noValues") }}</p>
          </AppCard>

          <AppCard v-if="hasKnockout" variant="outlined" padding="md">
            <div
              class="form-option form-option--clickable"
              @click="separateFirstRound = !separateFirstRound"
            >
              <div class="form-option-text">
                <span class="form-option-label">{{ t("drawRules.separate") }}</span>
                <span class="form-option-hint">{{ t("drawRules.separateHint") }}</span>
              </div>
              <AppToggle
                v-model="separateFirstRound"
                :aria-label="t('drawRules.separate')"
                @click.stop
              />
            </div>
          </AppCard>

          <p v-if="!feasible" class="dr-warn">
            <AppIcon :icon="TriangleAlert" size="sm" />
            {{ t("drawRules.infeasible") }}
          </p>
        </template>
      </template>
    </div>

    <template #footer>
      <AppButton variant="filled" block @click="handleSave">{{ t("common.save") }}</AppButton>
    </template>
  </AppModal>
</template>

<style scoped>
.dr-values {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  margin-top: var(--sp-2);
}
.dr-value {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
}
.dr-value-name {
  display: flex;
  align-items: baseline;
  gap: var(--sp-2);
  min-width: 0;
  font-size: var(--fs-sm);
}
.dr-value-count {
  color: var(--text-muted);
  font-size: var(--fs-xs);
}
.dr-note {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.dr-warn {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-2);
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--warning);
}
</style>
