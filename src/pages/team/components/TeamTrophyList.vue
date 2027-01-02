<script setup lang="ts">
/** Every title, as a tile in the colour of the tournament it was won in. */
import { Trophy } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { useRouter } from "vue-router"
import { AppCard, AppTile } from "@/shared/ui"
import { tournamentColorVars } from "@/shared/constants/tournamentColors"
import type { Tournament } from "@/domain/types/tournament"

defineProps<{ wins: Tournament[] }>()

const { t } = useI18n()
const router = useRouter()
</script>

<template>
  <AppCard :title="t('teams.detail.tournamentTitles')">
    <div class="trophies">
      <AppTile
        v-for="tw in wins"
        :key="tw.id"
        :colors="tournamentColorVars(tw)"
        @click="router.push(`/tournaments/${tw.id}`)"
      >
        <Trophy :size="28" aria-hidden="true" />
        <span>
          <strong>{{ tw.name }}</strong>
          {{ t("teams.detail.seasonN", { n: tw.season }) }}
        </span>
      </AppTile>
    </div>
  </AppCard>
</template>

<style scoped>
.trophies {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: var(--sp-2);
  padding: var(--sp-1) var(--sp-3) var(--sp-3);
}
strong {
  display: block;
  font-size: 17px;
  line-height: 1.2;
  overflow-wrap: anywhere;
}
</style>
