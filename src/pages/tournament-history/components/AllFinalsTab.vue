<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import DuelTile from "@/features/teams/components/DuelTile.vue"
import type { FinalEntry } from "../utils/types"

const props = defineProps<{ finals: FinalEntry[] }>()

const { t } = useI18n()

/** Newest season first. */
const rows = computed(() => [...props.finals].reverse())
</script>

<template>
  <div class="tiles">
    <DuelTile
      v-for="entry in rows"
      :key="entry.season"
      :winner="entry.champ"
      :loser="entry.runner"
      :score="entry.score"
      :label="t('history.stats.season', { n: entry.season })"
    />
  </div>
</template>

<style scoped src="./history-tiles.css"></style>
