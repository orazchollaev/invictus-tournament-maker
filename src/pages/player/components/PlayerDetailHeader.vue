<script setup lang="ts">
/**
 * Top row of the player page, on the same AppPageHeader as every other
 * detail page, in the team's colour: the shirt number, or the player's picture
 * when there is one, beside the name, position and power; edit button.
 */
import { computed } from "vue"
import { Pencil } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { AppButton, AppIcon, AppPageHeader } from "@/shared/ui"
import PlayerAvatar from "@/features/players/components/PlayerAvatar.vue"
import { teamColorVars } from "@/shared/constants/tournamentColors"
import type { Player } from "@/domain/types/player"
import type { Team } from "@/domain/types/team"

const props = defineProps<{
  player: Player
  team: Team | undefined
}>()

defineEmits<{ back: []; edit: [] }>()

const { t } = useI18n()

const bigNumber = computed(() => !!props.player.number && !props.player.image && !props.player.face)
const subtitle = computed(() =>
  [
    !bigNumber.value && props.player.number && `#${props.player.number}`,
    t(`players.positions.${props.player.position}`),
    `${t("players.form.power")} ${props.player.power}`,
  ]
    .filter(Boolean)
    .join(" · ")
)
</script>

<template>
  <AppPageHeader
    :title="player.name"
    :subtitle="subtitle"
    :colors="teamColorVars(team)"
    @back="$emit('back')"
  >
    <template #lead>
      <span v-if="bigNumber" class="number">
        {{ player.number }}
      </span>
      <PlayerAvatar
        v-else
        :name="player.name"
        :color="team?.color ?? '#999'"
        :image="player.image"
        :face="player.face"
        :size="64"
      />
    </template>

    <template #actions>
      <AppButton
        icon-only
        :title="t('players.form.editTitle')"
        :aria-label="t('players.form.editTitle')"
        @click="$emit('edit')"
      >
        <AppIcon :icon="Pencil" size="md" />
      </AppButton>
    </template>
  </AppPageHeader>
</template>

<style scoped>
.number {
  font-size: 68px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.05em;
  line-height: 0.9;
}
</style>
