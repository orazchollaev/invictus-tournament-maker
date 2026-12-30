<script setup lang="ts">
/** Every season of one tournament; a season opens its detail page. */
import { computed, ref, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { useI18n } from "vue-i18n"
import { Settings, Trash2 } from "@lucide/vue"
import { useTournamentStore } from "@/data/tournament/store"
import { useSettingsStore } from "@/data/settings/store"
import type { Tournament } from "@/domain/types/tournament"
import TournamentCard from "@/pages/tournaments/components/TournamentCard.vue"
import { groupSeasons } from "@/domain"
import { tournamentColorVars } from "@/shared/constants/tournamentColors"
import { showConfirm } from "@/shared/composables/useDialog"
import { AppPageHeader, AppPagination, type AppMenuItem } from "@/shared/ui"

const PAGE_SIZE = 24

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const store = useTournamentStore()
const settings = useSettingsStore()

// Read once: the param is gone while this page is still animating out.
const name = route.params.name as string
const seasons = computed(
  () => groupSeasons(store.tournaments.filter((tour) => tour.name === name))[0] ?? []
)
const isGrid = computed(() => settings.tournamentListView === "grid")

const page = ref(1)
const pagedSeasons = computed(() =>
  seasons.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE)
)

// The last season was deleted, or the tournament has a new name since.
watch(
  () => seasons.value.length,
  (count) => {
    if (!count) void router.replace("/tournaments")
  },
  { immediate: true }
)

type MenuKey = "settings" | "delete"

const menuItems = computed<AppMenuItem<MenuKey>[]>(() => [
  { key: "settings", label: t("tournament.settings"), icon: Settings },
  { key: "delete", label: t("common.delete"), icon: Trash2, danger: true },
])

async function onMenu(tour: Tournament, key: MenuKey) {
  if (key === "settings") {
    void router.push(`/tournaments/${tour.id}/settings`)
    return
  }
  const season = t("tournament.header.season", { n: tour.season })
  if (
    await showConfirm(`${name} · ${season}\n${t("tournaments.deleteConfirm")}`, {
      confirmLabel: t("tournaments.deleteLabel"),
      dangerous: true,
    })
  )
    store.remove(tour.id)
}
</script>

<template>
  <div class="page">
    <AppPageHeader
      :title="name"
      :subtitle="`${seasons.length} ${t('common.season', seasons.length === 1 ? 1 : 2)}`"
      :colors="tournamentColorVars({ name, color: seasons[0]?.color })"
      @back="router.push('/tournaments')"
    />
    <div class="t-list">
      <TransitionGroup name="list" tag="div" :class="isGrid ? 't-grid' : 't-list-inner'">
        <TournamentCard
          v-for="(tour, i) in pagedSeasons"
          :key="tour.id"
          :tour="tour"
          :title="t('tournament.header.season', { n: tour.season })"
          :compact="isGrid"
          :menu="menuItems"
          :style="{ '--i': i }"
          @open="router.push(`/tournaments/${tour.id}`)"
          @select="onMenu(tour, $event)"
        />
      </TransitionGroup>
      <AppPagination v-model="page" :total-items="seasons.length" :page-size="PAGE_SIZE" />
    </div>
  </div>
</template>
