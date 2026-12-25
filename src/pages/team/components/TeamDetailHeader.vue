<script setup lang="ts">
/**
 * Top row of the team page, on the same AppPageHeader as every other detail
 * page: back · crest · name over its power rating · ⋯ menu.
 */
import { computed } from "vue"
import { Handshake, Swords } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { AppMenu, AppPageHeader, AppStarRating, type AppMenuItem } from "@/shared/ui"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import type { Team } from "@/domain/types/team"

const props = defineProps<{ team: Team }>()
const emit = defineEmits<{ back: []; compare: []; friendly: [] }>()

const { t } = useI18n()

type MenuKey = "friendly" | "compare"

const menuItems = computed<AppMenuItem<MenuKey>[]>(() => [
  { key: "friendly", label: t("teams.friendly.title"), icon: Handshake },
  { key: "compare", label: t("teams.compare.button"), icon: Swords },
])

function onMenu(key: MenuKey) {
  if (key === "friendly") emit("friendly")
  else emit("compare")
}

// Cosmetic only — power (1-99) stays the source of truth for simulation.
const powerStars = computed(() => Math.round((props.team.power / 99) * 10) / 2)
</script>

<template>
  <AppPageHeader :title="team.name" @back="$emit('back')">
    <template #lead>
      <TeamCrest :team="team" :size="32" />
    </template>

    <template #subtitle>
      {{ t("teams.detail.powerRating") }}:
      <strong>{{ team.power }}</strong>
      <AppStarRating :value="powerStars" :size="11" />
    </template>

    <template #actions>
      <AppMenu :items="menuItems" :label="t('tournament.header.more')" @select="onMenu" />
    </template>
  </AppPageHeader>
</template>
