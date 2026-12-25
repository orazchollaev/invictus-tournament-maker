<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { UserCog } from "@lucide/vue"
import { phaseTab, type MainTab } from "../utils/types"
import { AppTabs, AppTab } from "@/shared/ui"
import { isRtl, type Locale } from "@/shared/i18n"

const props = defineProps<{
  activeTab: MainTab
  isLeagueFormat: boolean
  isGroupFormat: boolean
  isSwissFormat: boolean
  bracketAllowed: boolean
  /** Managed team's name — shows the manager tab first when set. */
  managerTeamName?: string
  /**
   * Custom format: one tab per phase, in graph order, labelled with the name
   * the user gave it. Its presence is what replaces the fixed tabs below.
   */
  phases?: { id: string; name: string }[]
  /** The predictions game tab, for formats that have picks to make. */
  showPredictions?: boolean
}>()

const emit = defineEmits<{
  changeTab: [tab: MainTab]
}>()

const { t, locale } = useI18n()

// Swiss shares the league tab and table, so only its label changes.
const leagueTabLabel = computed(() =>
  props.isSwissFormat ? t("tournament.tabs.swissPhase") : t("tournament.tabs.league")
)

// Swiss's knockout phase reads as "Bracket"; a pure league's reads as "Play Off".
const bracketTabLabel = computed(() =>
  props.isSwissFormat ? t("tournament.tabs.bracket") : t("tournament.tabs.playoff")
)

function onUpdate(value: string) {
  emit("changeTab", value as MainTab)
}
</script>

<template>
  <AppTabs
    :model-value="activeTab"
    sticky
    size="sm"
    :dir="isRtl(locale as Locale) ? 'rtl' : 'ltr'"
    @update:model-value="onUpdate"
  >
    <AppTab v-if="managerTeamName" value="manager" class="manager-tab">
      <UserCog :size="13" class="manager-tab-icon" />
      {{ managerTeamName }}
    </AppTab>

    <template v-if="phases?.length">
      <AppTab v-for="phase in phases" :key="phase.id" :value="phaseTab(phase.id)">
        {{ phase.name }}
      </AppTab>
    </template>

    <template v-else-if="isLeagueFormat">
      <AppTab value="league">{{ leagueTabLabel }}</AppTab>
      <AppTab v-if="bracketAllowed" value="bracket">
        {{ bracketTabLabel }}
      </AppTab>
    </template>

    <template v-else-if="isGroupFormat">
      <AppTab value="groups">{{ t("tournament.tabs.groups") }}</AppTab>
      <AppTab value="bracket">{{ t("tournament.tabs.bracket") }}</AppTab>
    </template>

    <template v-else>
      <AppTab value="bracket">{{ t("tournament.tabs.bracket") }}</AppTab>
    </template>

    <AppTab value="fixtures">{{ t("tournament.tabs.fixtures") }}</AppTab>

    <AppTab value="stats">{{ t("tournament.tabs.stats") }}</AppTab>

    <AppTab value="participants">{{ t("tournament.tabs.participants") }}</AppTab>

    <AppTab v-if="showPredictions" value="predictions">
      {{ t("predictions.tab") }}
    </AppTab>
  </AppTabs>
</template>

<style scoped>
.manager-tab {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.manager-tab-icon {
  flex-shrink: 0;
  color: var(--accent);
}
</style>
