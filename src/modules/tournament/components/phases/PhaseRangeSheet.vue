<script setup lang="ts">
/**
 * Which finishing places an edge carries. This is where the format is actually
 * decided — "1 to 8 out of four groups" is the top two of each group, and
 * "9 to 10" is the two best third-placed sides.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { AppSheet, AppButton, AppCard, AppStepper } from "@/components/ui"
import type { PhaseEdge, PhaseEdgeCarries } from "@/modules/tournament/types"

const props = defineProps<{
  edge: PhaseEdge
  sourceName: string
  targetName: string
  /** The source phase's field size — the highest place there is to take. */
  available: number
  /**
   * True when the source is a group phase: who advances is set there, by
   * qualifiers and wildcards, so there is no range to pick here. The sheet then
   * says where the number comes from instead of offering a control that would
   * be ignored.
   */
  derived?: boolean
  /** How many teams the connection carries, however that was decided. */
  carried: number
  /**
   * Set when the source is a play-off: how many survive it. Its standing is the
   * winners then the losers, so the sheet offers each as a one-tap choice.
   */
  winners?: number
}>()

const emit = defineEmits<{
  save: [fromRank: number, toRank: number, carries?: PhaseEdgeCarries]
  remove: []
  close: []
}>()

const { t } = useI18n()
const sheetRef = ref<InstanceType<typeof AppSheet>>()

/**
 * Winners or losers, when the edge is one of a play-off's two sets. Picking a
 * preset sets it; touching a stepper turns the range back into fixed places.
 */
const carries = ref<PhaseEdgeCarries | undefined>(
  props.winners !== undefined ? props.edge.carries : undefined
)

/** The places as they stand now — a set's places follow the play-off's size. */
function currentRange(): [number, number] {
  const w = props.winners
  if (w !== undefined && carries.value === "winners") return [1, w]
  if (w !== undefined && carries.value === "losers") return [w + 1, props.available]
  return [props.edge.fromRank, props.edge.toRank]
}

const [initialFrom, initialTo] = currentRange()
const fromRank = ref(initialFrom)
const toRank = ref(initialTo)

function onStepperInput() {
  carries.value = undefined
}

const max = computed(() => Math.max(1, props.available))
const count = computed(() => Math.max(0, toRank.value - fromRank.value + 1))

const presets = computed(() => {
  const w = props.winners
  if (w === undefined || w < 1) return []
  const out: { key: PhaseEdgeCarries; label: string; from: number; to: number }[] = [
    { key: "winners", label: t("tournament.phases.range.winners"), from: 1, to: w },
  ]
  if (props.available > w) {
    out.push({
      key: "losers",
      label: t("tournament.phases.range.losers"),
      from: w + 1,
      to: props.available,
    })
  }
  return out
})

function applyPreset(key: PhaseEdgeCarries, from: number, to: number) {
  carries.value = key
  fromRank.value = from
  toRank.value = to
}

function handleSave() {
  // The lower bound leads: raising it past the upper one means the user is
  // moving the window, not inverting it.
  const from = Math.min(fromRank.value, max.value)
  emit("save", from, Math.max(from, Math.min(toRank.value, max.value)), carries.value)
  sheetRef.value?.close()
}

function handleRemove() {
  emit("remove")
  sheetRef.value?.close()
}
</script>

<template>
  <AppSheet
    ref="sheetRef"
    :title="t('tournament.phases.range.title')"
    :subtitle="t('tournament.phases.range.subtitle', { from: sourceName, to: targetName })"
    @close="emit('close')"
  >
    <div class="phase-sheet-body">
      <AppCard variant="outlined" padding="md">
        <template v-if="derived">
          <p class="phase-config-note phase-config-note--lead">
            {{ t("tournament.phases.range.groupNote", { from: sourceName }) }}
          </p>
          <p class="phase-config-note">
            {{ t("tournament.phases.range.hint", { count: carried, to: targetName }) }}
          </p>
        </template>
        <template v-else>
          <div v-if="presets.length" class="phase-range-presets">
            <AppButton
              v-for="p in presets"
              :key="p.key"
              size="xs"
              :variant="carries === p.key ? 'filled' : 'outlined'"
              @click="applyPreset(p.key, p.from, p.to)"
            >
              {{ p.label }} ({{ p.from }}–{{ p.to }})
            </AppButton>
          </div>
          <AppStepper
            v-model="fromRank"
            :label="t('tournament.phases.range.from')"
            :min="1"
            :max="max"
            @update:model-value="onStepperInput"
          />
          <AppStepper
            v-model="toRank"
            :label="t('tournament.phases.range.to')"
            :min="1"
            :max="max"
            @update:model-value="onStepperInput"
          />
          <p class="phase-config-note">
            {{ t("tournament.phases.range.hint", { count, to: targetName }) }}
          </p>
        </template>
      </AppCard>
    </div>

    <template #footer>
      <div class="phase-sheet-footer">
        <AppButton variant="danger" @click="handleRemove">
          {{ t("tournament.phases.range.disconnect") }}
        </AppButton>
        <AppButton v-if="!derived" variant="filled" @click="handleSave">
          {{ t("common.save") }}
        </AppButton>
        <AppButton v-else variant="filled" @click="sheetRef?.close()">
          {{ t("common.close") }}
        </AppButton>
      </div>
    </template>
  </AppSheet>
</template>

<style scoped src="./phases.css"></style>
