<script setup lang="ts">
/**
 * One community dataset on the market list, on the same AppListItem as every
 * other list page: its first teams' crests (a club/country icon on listings
 * that carry none), the name over its description (or,
 * without one, its type and author), and the team and download counts.
 */
import { computed, ref, watch } from "vue"
import { useI18n } from "vue-i18n"
import { Download, Flag, Shield, Trophy } from "@lucide/vue"
import { AppChip, AppIcon, AppListItem } from "@/shared/ui"
import TeamCrest from "@/features/teams/components/TeamCrest.vue"
import { toLocalTeam } from "@/features/market/utils/toLocalTeam"
import { useMarketStore } from "@/data/market/store"
import type { MarketListing } from "@/data/market/types"
import type { Team } from "@/domain/types/team"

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
  <AppListItem :title="listing.label" :subtitle="subtitle" @open="emit('click')">
    <template #lead>
      <span class="dataset-crests" aria-hidden="true">
        <span v-for="team in crests" :key="team.id" class="dataset-crest">
          <TeamCrest :team="team" :size="24" />
        </span>
        <component
          :is="listing.type === 'country' ? Flag : Shield"
          v-if="!crests.length"
          :size="26"
          :stroke-width="1.75"
        />
      </span>
    </template>
    <template #trail>
      <span v-if="champion" class="champion" :title="t('market.creators.champion')">
        <AppIcon :icon="Trophy" size="xs" />
      </span>
      <AppChip square>{{ t("common.teams", { n: listing.teamCount }) }}</AppChip>
      <span class="downloads">
        <AppIcon :icon="Download" size="xs" />
        {{ listing.downloads }}
      </span>
    </template>
  </AppListItem>
</template>

<style scoped src="./market.css"></style>
<style scoped>
.champion {
  display: inline-flex;
  color: var(--gold-text);
}

.downloads {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: var(--fs-xs);
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
}
</style>
