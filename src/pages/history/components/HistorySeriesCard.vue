<script setup lang="ts">
/** A tournament in its own colour: who won it last, large, and who did before. */
import { Trophy } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import type { Team } from "@/domain/types/team"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import { AppIcon, AppTile } from "@/shared/ui"
import type { ColorVars } from "@/shared/constants/tournamentColors"

defineProps<{
  name: string
  seasons: string
  champion: Team
  previous: Team[]
  colors: ColorVars
}>()

const { t } = useI18n()
</script>

<template>
  <AppTile :colors="colors">
    <span class="top">
      <span class="cut">{{ name }}</span>
      <span class="seasons">{{ seasons }}</span>
    </span>
    <span class="champion">
      <TeamCrest :team="champion" :size="52" />
      <span class="who">
        {{ t("history.lastChampion") }}
        <strong class="cut">{{ champion.name }}</strong>
      </span>
      <AppIcon :icon="Trophy" size="xl" />
    </span>
    <span v-if="previous.length" class="previous">
      <TeamCrest v-for="team in previous" :key="team.id" :team="team" :size="22" />
      {{ t("history.previousChampions") }}
    </span>
  </AppTile>
</template>

<style scoped>
.cut {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.top {
  display: flex;
  justify-content: space-between;
  gap: var(--sp-3);
  font-size: var(--fs-base);
  font-weight: 600;
}
.seasons {
  flex-shrink: 0;
}
.champion {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}
.who {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}
.who strong {
  font-size: 26px;
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.2;
}
.previous {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
}
</style>
