<script setup lang="ts">
import { computed } from "vue"
import { useI18n } from "vue-i18n"
import { Trophy } from "@lucide/vue"
import type { GroupMatch, GroupStanding } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import { useTeamLookup } from "@/features/teams/composables/useTeamLookup"
import { AppCard } from "@/shared/ui"
import StandingsTable, { type StandingsLine } from "./StandingsTable.vue"
import { splitIntoZones, type RankKind, type StandingsZone } from "../utils/standingsZones"

/**
 * Where a block of finishing places goes next, for a table that feeds more
 * than one thing: top four into the cup, next four into a plate.
 */
export interface StandingsBand {
  /** 1-based, inclusive. */
  fromRank: number
  toRank: number
  /** The destination's own name, shown above its places. */
  label: string
  /** Which of the band colours to use; wraps past the last one. */
  colorIdx: number
}

const props = defineProps<{
  standings: GroupStanding[]
  matches: GroupMatch[]
  teams: Team[]
  isFinished: boolean
  promotionCount?: number
  playoffQualifierCount?: number
  relegationCount: number
  /** A lower division's promotion play-off places, 1-based inclusive. */
  promotionPlayoffRange?: { fromRank: number; toRank: number }
  /** When set, replaces the promotion and play-off places above. */
  bands?: StandingsBand[]
}>()

const { t } = useI18n()
const { teamById } = useTeamLookup(() => props.teams)

const BAND_KINDS: RankKind[] = ["through", "band-1", "band-2", "band-3"]

/** Past this many rows they no longer slide into place. */
const ANIMATE_ROWS_MAX = 24

const zones = computed<StandingsZone[]>(() => {
  const size = props.standings.length
  const out: StandingsZone[] = []
  // First, so bands do not hide it: a custom table can feed a next phase and
  // still drop its bottom places out of the tournament.
  if (props.relegationCount > 0)
    out.push({
      fromRank: size - props.relegationCount + 1,
      toRank: size,
      kind: "down",
      label: t("promotion.relegated"),
    })
  if (props.bands) {
    for (const band of props.bands)
      out.push({
        fromRank: band.fromRank,
        toRank: band.toRank,
        kind: BAND_KINDS[band.colorIdx % BAND_KINDS.length],
        label: band.label,
      })
    return out
  }
  if (props.promotionCount)
    out.push({ fromRank: 1, toRank: props.promotionCount, kind: "up", label: t("promotion.up") })
  const range = props.promotionPlayoffRange
  if (range) out.push({ ...range, kind: "maybe", label: t("promotion.playoffTitle") })
  else if (props.playoffQualifierCount)
    out.push({
      fromRank: 1,
      toRank: props.playoffQualifierCount,
      kind: "through",
      label: t("promotion.playoffShort"),
    })
  return out
})

const lines = computed<StandingsLine[]>(() => {
  const rowLine = (i: number, kind: RankKind | null): StandingsLine => {
    const row = props.standings[i]
    return { key: row.teamId, row, rank: i + 1, kind, lead: i === 0 && row.played > 0 }
  }
  if (!zones.value.length) return props.standings.map((_, i) => rowLine(i, null))

  return splitIntoZones(props.standings.length, zones.value).flatMap((z) => [
    // A table that opens with places leading nowhere needs no line to say so.
    ...(z.label || z.fromRank > 1
      ? [
          {
            key: `zone-${z.fromRank}`,
            heading: z.label,
            range: z.fromRank === z.toRank ? `${z.fromRank}` : `${z.fromRank}–${z.toRank}`,
          },
        ]
      : []),
    ...Array.from({ length: z.toRank - z.fromRank + 1 }, (_, i) =>
      rowLine(z.fromRank - 1 + i, z.kind)
    ),
  ])
})
</script>

<template>
  <AppCard>
    <StandingsTable
      :lines="lines"
      :team-of="teamById"
      :matches="matches"
      :still="standings.length > ANIMATE_ROWS_MAX"
    >
      <template #note="{ row }">
        <Trophy
          v-if="isFinished && row.teamId === standings[0]?.teamId"
          :size="16"
          :aria-label="t('tournament.champion')"
        />
      </template>
    </StandingsTable>
  </AppCard>
</template>
