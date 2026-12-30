<script setup lang="ts">
/**
 * Top row of the team page, on the same AppPageHeader as every other detail
 * page, in the team's colour: crest and name over its power rating, ⋯ menu, tabs.
 * On the squad tab it also adds players.
 */
import { computed } from "vue"
import { Handshake, Plus, Sparkles, Swords, UserPlus } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import {
  AppButton,
  AppIcon,
  AppMenu,
  AppPageHeader,
  AppStarRating,
  type AppMenuItem,
} from "@/shared/ui"
import type { SquadDialog } from "../composables/useTeamDetailTabs"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import { teamColorVars } from "@/shared/constants/tournamentColors"
import type { Team } from "@/domain/types/team"

const props = defineProps<{ team: Team; collapsed?: boolean; squad?: boolean }>()
const emit = defineEmits<{ back: []; compare: []; friendly: []; addPlayers: [how: SquadDialog] }>()

const { t } = useI18n()

type MenuKey = "friendly" | "compare" | "pick" | "generate"

const menuItems = computed<AppMenuItem<MenuKey>[]>(() => [
  ...(props.squad
    ? [
        { key: "pick" as const, label: t("players.pick.title"), icon: UserPlus },
        { key: "generate" as const, label: t("players.generate.buttonLabel"), icon: Sparkles },
      ]
    : []),
  { key: "friendly", label: t("teams.friendly.title"), icon: Handshake },
  { key: "compare", label: t("teams.compare.button"), icon: Swords },
])

function onMenu(key: MenuKey) {
  if (key === "friendly") emit("friendly")
  else if (key === "compare") emit("compare")
  else emit("addPlayers", key)
}

// Cosmetic only — power (1-99) stays the source of truth for simulation.
const powerStars = computed(() => Math.round((props.team.power / 99) * 10) / 2)
</script>

<template>
  <AppPageHeader
    :title="team.name"
    :colors="teamColorVars(team)"
    :collapsed="collapsed"
    @back="$emit('back')"
  >
    <template #lead>
      <TeamCrest :team="team" :size="52" />
    </template>

    <template #subtitle>
      {{ t("teams.detail.powerRating") }}:
      <strong>{{ team.power }}</strong>
      <AppStarRating :value="powerStars" :size="13" class="stars" />
    </template>

    <template #actions>
      <AppButton v-if="squad" variant="filled" @click="emit('addPlayers', 'add')">
        <AppIcon :icon="Plus" size="xs" />
        {{ t("players.form.addTitle") }}
      </AppButton>
      <AppMenu :items="menuItems" :label="t('tournament.header.more')" @select="onMenu" />
    </template>

    <template #tabs><slot name="tabs" /></template>
  </AppPageHeader>
</template>

<style scoped>
/* Gold would vanish on a yellow team. */
.stars {
  --warning: var(--t-ink);
  --border: color-mix(in srgb, var(--t-ink) 45%, transparent);
}
</style>
