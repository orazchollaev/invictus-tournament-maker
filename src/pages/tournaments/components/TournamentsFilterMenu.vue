<script setup lang="ts">
/** Sort filter for the tournaments list — thin wrapper around the shared AppSortFilterMenu. */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { useListViewOptions } from "@/shared/composables/useListViewOptions"
import type { TournamentsSortKey, TournamentListView } from "@/data/settings/store"
import { AppSortFilterMenu } from "@/shared/ui"

const sortKey = defineModel<TournamentsSortKey>("sortKey", { required: true })
const sortAsc = defineModel<boolean>("sortAsc", { required: true })
const view = defineModel<TournamentListView>("view", { required: true })

const { t } = useI18n()
const viewOptions = useListViewOptions()

const sortOptions = computed(() => [
  { value: "default" as const, label: t("teams.sortDefault") },
  { value: "name" as const, label: t("teamSelector.sortName") },
  { value: "season" as const, label: t("history.table.season") },
])
</script>

<template>
  <AppSortFilterMenu
    v-model:sort-key="sortKey"
    v-model:sort-asc="sortAsc"
    v-model:view="view"
    :view-options="viewOptions"
    :sort-options="sortOptions"
  />
</template>
