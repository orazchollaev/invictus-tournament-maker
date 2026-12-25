<script setup lang="ts">
/**
 * The champion on one card: crest, name and the competition it won. Square
 * (1080×1080) for feeds, or a 1080×1920 story for Shorts, Reels and TikTok.
 */
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { Trophy } from "@lucide/vue"
import { AppIcon } from "@/shared/ui"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import PosterBrand from "./PosterBrand.vue"

const props = defineProps<{
  tournament: Tournament
  champion: Team
  story?: boolean
}>()

const { t } = useI18n()

const meta = computed(() =>
  [
    t("tournament.header.season", { n: props.tournament.season }),
    t("tournament.header.teams", { n: props.tournament.teamIds.length }),
  ].join(" · ")
)
</script>

<template>
  <article class="champ" :class="{ 'champ--story': story }">
    <div class="champ-body">
      <span class="champ-label">
        <AppIcon :icon="Trophy" size="lg" />
        {{ t("tournament.champion") }}
      </span>
      <TeamCrest :team="champion" :size="story ? 320 : 240" />
      <h1 class="champ-name">{{ champion.name }}</h1>
      <div class="champ-rule" :style="{ background: champion.color ?? 'var(--gold)' }" />
      <p class="champ-tournament">{{ tournament.name }}</p>
      <p class="champ-meta">{{ meta }}</p>
    </div>
    <footer class="champ-foot"><PosterBrand /></footer>
  </article>
</template>

<style scoped>
/* A fixed-size image, never a responsive page: plain pixels, not type-scale tokens. */
.champ {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 1080px;
  height: 1080px;
  padding: 64px;
  background: var(--bg);
  color: var(--text);
  font-family: var(--font);
  border: 16px solid var(--gold-faint);
}
.champ--story {
  height: 1920px;
  padding: 96px 64px;
}
.champ-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 28px;
  text-align: center;
}
.champ-label {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 30px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--gold-text);
}
.champ-name {
  margin: 0;
  font-size: 76px;
  font-weight: 800;
  line-height: 1.05;
}
.champ--story .champ-name {
  font-size: 92px;
}
.champ-rule {
  width: 160px;
  height: 8px;
  border-radius: 4px;
}
.champ-tournament {
  margin: 0;
  font-size: 36px;
  font-weight: 700;
}
.champ-meta {
  margin: 0;
  font-size: 24px;
  color: var(--text-muted);
}
.champ-foot {
  font-size: 20px;
  text-align: center;
  color: var(--text-muted);
}
</style>
