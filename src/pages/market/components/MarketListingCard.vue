<script setup lang="ts">
/**
 * One community dataset on the market list: the name over its description (or,
 * without one, its type and author), its first teams' crests (a club/country
 * icon on listings that carry none), and the team and download counts. It
 * opens the dataset's sheet, where the download is.
 */
import { computed, ref, watch } from "vue"
import { useI18n } from "vue-i18n"
import { Download, Flag, Shield, Trophy } from "@lucide/vue"
import { AppIcon } from "@/shared/ui"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import { toLocalTeam } from "@/features/market/utils/toLocalTeam"
import { useMarketStore } from "@/data/market/store"
import type { MarketListing } from "@/data/market/types"
import type { Team } from "@/domain/types/team"
import MarketTile from "./MarketTile.vue"

const props = defineProps<{ listing: MarketListing }>()
const emit = defineEmits<{ click: [] }>()

const { t } = useI18n()
const market = useMarketStore()

/** The author is the reigning creator of the week. */
const champion = computed(() => market.champion?.authorUid === props.listing.authorUid)

const crests = ref<Team[]>([])
watch(
  () => props.listing.preview,
  async (teams) => {
    crests.value = teams.map((x) => toLocalTeam(x))
    // The crest engine is loaded only when a team actually has a crest to draw.
    if (!teams.some((x) => x.crest)) return
    const { renderCrestDataUrl } = await import("@/domain/crest")
    if (teams === props.listing.preview)
      crests.value = teams.map((x) => toLocalTeam(x, renderCrestDataUrl))
  },
  { immediate: true }
)

const subtitle = computed(
  () =>
    props.listing.description ||
    [t(`market.type.${props.listing.type}`), props.listing.authorName].join(" · ")
)
</script>

<template>
  <MarketTile
    :title="listing.label"
    :description="subtitle"
    :action="t('market.download')"
    @click="emit('click')"
  >
    <template v-if="champion" #badge>
      <span class="champion">
        <AppIcon :icon="Trophy" size="xs" />
        {{ t("market.creators.champion") }}
      </span>
    </template>
    <template #meta>
      {{ t("common.teams", { n: listing.teamCount }) }} ·
      <span class="downloads">
        <AppIcon :icon="Download" size="xs" />
        {{ listing.downloads }}
      </span>
    </template>
    <template #crests>
      <TeamCrest v-for="team in crests" :key="team.id" :team="team" :size="28" />
      <component
        :is="listing.type === 'country' ? Flag : Shield"
        v-if="!crests.length"
        :size="26"
        :stroke-width="1.75"
      />
    </template>
  </MarketTile>
</template>

<style scoped>
.downloads {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  white-space: nowrap;
}
.champion {
  display: inline-flex;
  align-items: center;
  gap: var(--sp-1);
  max-width: 50%;
  padding: var(--sp-1) var(--sp-2);
  border-radius: var(--radius-pill);
  background: var(--t-accent);
  color: var(--t-accent-ink);
  font-size: var(--fs-xs);
  font-weight: 600;
  line-height: 1.2;
}
</style>
