<script setup lang="ts">
/** A ranking of players, each in the colour of its team. */
import { computed } from "vue"
import { usePlayersStore } from "@/data/players/store"
import { useTeamsStore } from "@/data/teams/store"
import RankedList from "@/features/teams/components/RankedList.vue"
import { useTeamLookup } from "@/features/teams/composables/useTeamLookup"
import PlayerAvatar from "./PlayerAvatar.vue"

const props = defineProps<{
  items: { playerId: string; name: string; teamId: string; value: string | number; sub: string }[]
  label: string
  unit: string
}>()
defineEmits<{ open: [playerId: string] }>()

const players = usePlayersStore()
const teams = useTeamsStore()
const { teamById } = useTeamLookup(() => teams.teams)

const rows = computed(() =>
  props.items.map((item) => {
    const team = teamById(item.teamId) ?? { name: "", color: "" }
    return {
      key: item.playerId,
      title: item.name,
      sub: [team.name, item.sub].filter(Boolean).join(" · "),
      value: item.value,
      team,
      player: players.byId(item.playerId),
    }
  })
)
</script>

<template>
  <RankedList :items="rows" :label="label" :unit="unit" @open="(id) => $emit('open', id)">
    <template #badge="{ item, size }">
      <PlayerAvatar
        class="avatar"
        :name="item.title"
        :number="item.player?.number"
        :image="item.player?.image"
        :face="item.player?.face"
        :color="item.team.color"
        :size="size"
      />
    </template>
  </RankedList>
</template>

<style scoped>
/* On the leader's tile the avatar is the tile's own colour. */
.avatar {
  flex: none;
  box-shadow: 0 0 0 2px color-mix(in srgb, currentColor 35%, transparent);
}
</style>
