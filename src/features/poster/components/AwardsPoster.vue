<script setup lang="ts">
/**
 * The awards as one image: every award, then the Team of the Tournament on
 * its pitch. 1080 wide at its natural height, or framed into a 9:16 story.
 */
import { useI18n } from "vue-i18n"
import { Award } from "@lucide/vue"
import { AppIcon } from "@/shared/ui"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import { useTournamentAwards } from "@/features/awards/composables/useTournamentAwards"
import AwardsList from "@/features/awards/components/AwardsList.vue"
import AwardsPitch from "@/features/awards/components/AwardsPitch.vue"
import PosterBrand from "./PosterBrand.vue"

const props = defineProps<{ tournament: Tournament; teams: Team[] }>()

const { t } = useI18n()
const { rows, pitch } = useTournamentAwards(
  () => props.tournament,
  () => props.teams
)
</script>

<template>
  <article class="aw">
    <header class="aw-head">
      <span class="aw-kicker">
        <AppIcon :icon="Award" size="xl" />
        {{ t("awards.title") }}
      </span>
      <h1 class="aw-name">{{ tournament.name }}</h1>
      <p class="aw-meta">{{ t("tournament.header.season", { n: tournament.season }) }}</p>
    </header>

    <AwardsList :rows="rows" :teams="teams" large />

    <section v-if="pitch.length" class="aw-tot">
      <h2 class="aw-heading">{{ t("awards.teamOfTournament") }}</h2>
      <AwardsPitch :slots="pitch" :teams="teams" large />
    </section>

    <footer class="aw-foot"><PosterBrand /></footer>
  </article>
</template>

<style scoped>
/* A fixed-size image, never a responsive page: plain pixels, not type-scale tokens. */
.aw {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 32px;
  width: 1080px;
  padding: 64px;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font);
  border: 16px solid var(--gold-faint);
}
.aw-head {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  text-align: center;
}
.aw-kicker {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 30px;
  font-weight: 800;
  color: var(--gold-text);
}
.aw-kicker :deep(svg) {
  width: 36px;
  height: 36px;
}
.aw-name {
  margin: 0;
  font-size: 64px;
  font-weight: 800;
  line-height: 1.05;
}
.aw-meta {
  margin: 0;
  font-size: 26px;
  color: var(--text-muted);
}
.aw-tot {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.aw-heading {
  margin: 0;
  font-size: 36px;
  font-weight: 800;
  text-align: center;
}
.aw-foot {
  font-size: 20px;
  text-align: center;
  color: var(--text-muted);
}
</style>
