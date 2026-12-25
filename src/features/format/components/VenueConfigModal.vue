<script setup lang="ts">
/**
 * Where a tournament's matches are played: its own home edge, and whether a
 * one-off final goes to neutral ground. Used by both the create page and the
 * settings page — neither setting touches a fixture, so the two pages need
 * nothing different from it.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { AppButton, AppCard, AppModal, AppStepper, AppToggleRow } from "@/shared/ui"
import { useSettingsStore } from "@/data/settings/store"
import type { VenueConfigPayload } from "../utils/types"

const props = withDefaults(
  defineProps<
    VenueConfigPayload & {
      /** False where there is no final to move — a league without a playoff, or a custom graph. */
      showNeutralFinal?: boolean
    }
  >(),
  { showNeutralFinal: true }
)

const emit = defineEmits<{ save: [VenueConfigPayload]; close: [] }>()

const { t } = useI18n()
const settings = useSettingsStore()

const modalRef = ref<InstanceType<typeof AppModal>>()
const custom = ref(props.homeAdvantage !== null)
const value = ref(props.homeAdvantage ?? settings.homeAdvantage)
const neutralFinal = ref(props.neutralFinal)

const appDefaultHint = computed(() =>
  t("tournament.venue.appDefaultHint", { n: settings.homeAdvantage })
)

function handleSave() {
  emit("save", {
    homeAdvantage: custom.value ? value.value : null,
    neutralFinal: props.showNeutralFinal && neutralFinal.value,
  })
  modalRef.value?.close()
}
</script>

<template>
  <AppModal
    ref="modalRef"
    :title="t('tournament.venue.title')"
    width="420px"
    @close="emit('close')"
  >
    <div class="form-stack">
      <AppCard variant="outlined" padding="md" :title="t('tournament.venue.homeAdvantage')">
        <AppToggleRow
          v-model="custom"
          :label="t('tournament.venue.customHomeAdvantage')"
          :hint="appDefaultHint"
        />
        <AppStepper
          v-if="custom"
          v-model="value"
          :label="t('tournament.venue.homeAdvantage')"
          :min="0"
          :max="20"
          :hint="t('tournament.venue.homeAdvantageHint')"
        />
      </AppCard>

      <AppCard
        v-if="showNeutralFinal"
        variant="outlined"
        padding="md"
        :title="t('tournament.settingsPage.legsPerMatch.final')"
      >
        <AppToggleRow
          v-model="neutralFinal"
          :label="t('tournament.venue.neutralFinal')"
          :hint="t('tournament.venue.neutralFinalHint')"
        />
      </AppCard>
    </div>

    <template #footer>
      <AppButton variant="filled" block @click="handleSave">{{ t("common.save") }}</AppButton>
    </template>
  </AppModal>
</template>
