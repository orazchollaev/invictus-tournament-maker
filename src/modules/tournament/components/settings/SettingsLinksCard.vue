<script setup lang="ts">
/**
 * Linked competitions: places x–y of another competition enter this one's
 * next season (a league's top four into the continental cup, qualifying
 * groups into the finals). Saved on its own button, like the calendar: it
 * changes nothing about the season being played.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { Link2, Plus, Trash2 } from "@lucide/vue"
import { AppButton, AppCard, AppField, AppIcon, AppNumberInput, AppSelect } from "@/components/ui"
import type { Team } from "@/modules/teams/types"
import type { CompetitionLink, Tournament } from "@/modules/tournament/types"
import { MAX_LINK_PLACES, latestFinishedSeason, linkedEntrants, uid } from "@/engine"
import { useTournamentStore } from "@/modules/tournament/store"

const props = defineProps<{ tournament: Tournament; teams: Team[] }>()

const { t } = useI18n()
const store = useTournamentStore()

const links = computed(() => props.tournament.links ?? [])

/** Every other competition, by name: a link names its source, not one season. */
const sources = computed(() => {
  const names = new Set(
    store.tournaments.map((x) => x.name).filter((n) => n !== props.tournament.name)
  )
  return [...names].sort((a, b) => a.localeCompare(b)).map((n) => ({ value: n, label: n }))
})

const source = ref("")
const fromRank = ref(1)
const toRank = ref(4)

function add() {
  if (!source.value) return
  const link: CompetitionLink = {
    id: uid(),
    source: source.value,
    fromRank: Math.min(fromRank.value, toRank.value),
    toRank: Math.max(fromRank.value, toRank.value),
  }
  store.setCompetitionLinks(props.tournament.id, [...links.value, link])
}

function remove(id: string) {
  store.setCompetitionLinks(
    props.tournament.id,
    links.value.filter((l) => l.id !== id)
  )
}

function sourceSeason(link: CompetitionLink) {
  return latestFinishedSeason(link.source, store.tournaments)
}

const others = computed(() => store.tournaments.filter((x) => x.name !== props.tournament.name))
const preview = computed(() =>
  linkedEntrants(links.value, others.value)
    .map((id) => props.teams.find((tm) => tm.id === id)?.name ?? id)
    .join(", ")
)
</script>

<template>
  <AppCard padding="md">
    <template #title>
      <AppIcon :icon="Link2" size="md" />
      {{ t("links.title") }}
    </template>

    <p class="lk-muted">{{ t("links.hint") }}</p>

    <ul v-if="links.length" class="lk-list">
      <li v-for="link in links" :key="link.id" class="lk-row">
        <div class="lk-main">
          <span class="lk-name">
            {{ t("links.row", { from: link.fromRank, to: link.toRank, name: link.source }) }}
          </span>
          <span class="lk-muted">
            {{
              sourceSeason(link)
                ? t("links.fromSeason", { n: sourceSeason(link)!.season })
                : t("links.noFinished")
            }}
          </span>
        </div>
        <AppButton
          icon-only
          size="sm"
          variant="text"
          :aria-label="t('common.delete')"
          @click="remove(link.id)"
        >
          <AppIcon :icon="Trash2" size="sm" />
        </AppButton>
      </li>
    </ul>
    <p v-if="preview" class="lk-muted lk-preview">{{ t("links.preview", { teams: preview }) }}</p>

    <div v-if="sources.length" class="lk-add">
      <AppField :label="t('links.source')" layout="stack">
        <AppSelect
          v-model="source"
          :options="sources"
          :placeholder="t('links.pickSource')"
          searchable
        />
      </AppField>
      <AppField :label="t('links.fromRank')" layout="split">
        <AppNumberInput v-model="fromRank" :min="1" :max="256" size="sm" />
      </AppField>
      <AppField :label="t('links.toRank')" layout="split">
        <AppNumberInput
          v-model="toRank"
          :min="fromRank"
          :max="fromRank + MAX_LINK_PLACES - 1"
          size="sm"
        />
      </AppField>
      <AppButton size="sm" variant="filled" :disabled="!source" @click="add">
        <AppIcon :icon="Plus" size="sm" />
        {{ t("links.add") }}
      </AppButton>
    </div>
    <p v-else class="lk-muted">{{ t("links.noSources") }}</p>
  </AppCard>
</template>

<style scoped>
.lk-muted {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
}
.lk-list {
  margin: var(--sp-3) 0 0;
  padding: 0;
  list-style: none;
}
.lk-row {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-2) 0;
}
.lk-row + .lk-row {
  border-top: 1px solid var(--border-light);
}
.lk-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}
.lk-name {
  font-weight: 600;
}
.lk-preview {
  margin-top: var(--sp-2);
}
.lk-add {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--sp-2);
  margin-top: var(--sp-3);
  padding-top: var(--sp-3);
  border-top: 1px solid var(--border-light);
}
.lk-add > .btn {
  align-self: flex-end;
}
</style>
