<script setup lang="ts">
/**
 * Top of the tournament page in the tournament's own colour: back and the
 * actions, the name large below them with its season switcher and progress,
 * then the page's tabs (the `tabs` slot).
 *
 * Every action used to be an unlabelled icon in this row, with the same check
 * mark meaning both "saved" and "advance to the knockout". Now only a step the
 * tournament is waiting on (advance, start the playoff, a new season) gets a
 * labelled button; Save shows only while there is something to save; and the
 * rest — simulate all, undo, share as image, manager mode, settings — sit
 * behind the ⋯ menu.
 */
import { computed } from "vue"
import {
  ArrowLeftRight,
  ArrowRight,
  Award,
  BarChart2,
  CalendarDays,
  ImageDown,
  RefreshCw,
  Save,
  Settings,
  Undo2,
  UserCog,
  Zap,
} from "@lucide/vue"
import {
  AppButton,
  AppIcon,
  AppMenu,
  AppPageHeader,
  AppSelect,
  type AppMenuItem,
} from "@/shared/ui"
import { useI18n } from "vue-i18n"
import type { ColorVars } from "@/shared/constants/tournamentColors"

const props = defineProps<{
  name: string
  colors: ColorVars
  /** Scrolled down: only the tabs stay. */
  collapsed?: boolean
  season: number
  /** Matches played out of those drawn so far. */
  progress: { played: number; total: number }
  isFinished: boolean
  /** Every group is done and the bracket hasn't been seeded yet. */
  showAdvance: boolean
  /**
   * Overrides the Advance button's label. The custom format names the phase it
   * is about to draw, since "Advance to Knockout" says nothing when the next
   * stage is a table the user called something else.
   */
  advanceLabel?: string
  /** The (top-tier) season is finished, playoff enabled, not yet started. */
  showStartPlayoff: boolean
  /** Every recorded season of this tournament, oldest first. One entry (or
   *  none) means there is nothing to switch to, so the picker hides. */
  seasons: { value: string; label: string }[]
  currentSeasonId: string
  /** Manager mode: the user owes the season a match of his own, so bulk
   *  simulation is off the table until he has played it. */
  managerBlocked?: boolean
  /** No manager yet, and the season hasn't played a match — the only window
   *  in which taking charge of a side is still on offer. */
  canBecomeManager?: boolean
  /** Monte Carlo branches per fixed format; a custom phase graph fits none. */
  canPredict?: boolean
  /** The last simulation can still be taken back (see the store's undo). */
  canUndo?: boolean
  /** Changes since the last save; the Save button shows only while there are some. */
  unsaved?: boolean
  saving?: boolean
  /** The poster image is being made; its menu entry waits until it is done. */
  sharingImage?: boolean
  /** A transfer window ran before this season, so its sheet can be reopened. */
  hasTransfers?: boolean
}>()

const emit = defineEmits<{
  back: []
  openNewSeason: []
  simulateAll: []
  undo: []
  openSettings: []
  advance: []
  startPlayoff: []
  openManagerPicker: []
  predict: []
  shareImage: []
  openAwards: []
  showTransfers: []
  openCalendar: []
  save: []
  switchSeason: [id: string]
}>()

const { t } = useI18n()

const seasonModel = computed({
  get: () => props.currentSeasonId,
  set: (id: string) => emit("switchSeason", id),
})

/** A step the tournament is waiting on, if any. */
const nextStep = computed(() => {
  if (props.showAdvance) {
    return {
      label: props.advanceLabel ?? t("tournament.advanceToKnockout"),
      icon: ArrowRight,
      run: () => emit("advance"),
    }
  }
  if (props.showStartPlayoff) {
    return {
      label: t("leaguePlayoff.startPlayoff"),
      icon: ArrowRight,
      run: () => emit("startPlayoff"),
    }
  }
  if (props.isFinished) {
    return { label: t("tournament.newSeason"), icon: RefreshCw, run: () => emit("openNewSeason") }
  }
  return null
})

type MenuKey =
  | "simulateAll"
  | "undo"
  | "predict"
  | "transfers"
  | "awards"
  | "calendar"
  | "shareImage"
  | "manager"
  | "settings"

const menuItems = computed(() => {
  const items: AppMenuItem<MenuKey>[] = []
  if (!props.isFinished) {
    items.push({
      key: "simulateAll",
      label: props.managerBlocked ? t("manager.settings.blocked") : t("tournament.simulateAll"),
      icon: Zap,
      disabled: props.managerBlocked,
    })
  }
  if (props.canUndo) {
    items.push({ key: "undo", label: t("tournament.undoSimulation"), icon: Undo2 })
  }
  if (props.canPredict) {
    items.push({
      key: "predict",
      label: t("tournament.settingsPage.simulation.title"),
      icon: BarChart2,
    })
  }
  items.push({ key: "calendar", label: t("calendar.title"), icon: CalendarDays })
  if (props.hasTransfers) {
    items.push({ key: "transfers", label: t("tournament.transfers.title"), icon: ArrowLeftRight })
  }
  if (props.isFinished) {
    items.push({ key: "awards", label: t("awards.title"), icon: Award })
  }
  items.push({
    key: "shareImage",
    label: t("tournament.shareImage"),
    icon: ImageDown,
    disabled: props.sharingImage,
  })
  if (props.canBecomeManager) {
    items.push({ key: "manager", label: t("manager.settings.title"), icon: UserCog })
  }
  items.push({ key: "settings", label: t("tournament.settings"), icon: Settings })
  return items
})

function onMenu(key: MenuKey) {
  if (key === "simulateAll") emit("simulateAll")
  else if (key === "undo") emit("undo")
  else if (key === "predict") emit("predict")
  else if (key === "transfers") emit("showTransfers")
  else if (key === "calendar") emit("openCalendar")
  else if (key === "shareImage") emit("shareImage")
  else if (key === "awards") emit("openAwards")
  else if (key === "manager") emit("openManagerPicker")
  else emit("openSettings")
}
</script>

<template>
  <AppPageHeader
    class="dh"
    :title="name"
    :colors="colors"
    :collapsed="collapsed"
    @back="emit('back')"
  >
    <template #subtitle>
      <!-- A plain text dropdown under the name; AppSelect's field look is
           stripped in detail.css. -->
      <span v-if="seasons.length > 1" class="dh-season-select">
        <AppSelect v-model="seasonModel" size="sm" :options="seasons" />
      </span>
      <template v-else>{{ t("tournament.header.season", { n: season }) }}</template>
      <span class="dh-bar" aria-hidden="true">
        <span :style="{ width: `${(100 * progress.played) / (progress.total || 1)}%` }" />
      </span>
      <span class="dh-count">{{ progress.played }} / {{ progress.total }}</span>
    </template>

    <template #actions>
      <AppButton
        v-if="unsaved"
        icon-only
        variant="tonal"
        :disabled="saving"
        :title="t('tournament.save')"
        :aria-label="t('tournament.save')"
        @click="emit('save')"
      >
        <AppIcon :icon="Save" size="md" />
      </AppButton>
      <AppButton
        v-if="nextStep"
        size="sm"
        variant="filled"
        class="dh-next"
        :title="nextStep.label"
        @click="nextStep.run"
      >
        <AppIcon :icon="nextStep.icon" size="sm" />
        <span class="dh-next-label">{{ nextStep.label }}</span>
      </AppButton>
      <AppMenu :items="menuItems" :label="t('tournament.header.more')" @select="onMenu" />
    </template>

    <template #tabs><slot name="tabs" /></template>
  </AppPageHeader>
</template>

<style src="./detail.css"></style>
