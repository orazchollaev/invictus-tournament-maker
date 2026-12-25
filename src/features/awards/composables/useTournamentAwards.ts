// The end-of-season awards (domain/season/awards.ts), turned into rows the awards
// sheet, the awards image and the history tab can draw: an icon, the award's
// name, who won it and the figure behind it.
import { computed, type Component } from "vue"
import { useI18n } from "vue-i18n"
import { Flame, Goal, Hand, HeartHandshake, Shield, Star, Trophy, Zap } from "@lucide/vue"
import { computeAwards, type PlayerAward, type TournamentAwards } from "@/domain"
import { usePlayersStore } from "@/data/players/store"
import type { PlayerPosition } from "@/domain/types/player"
import type { Team } from "@/domain/types/team"
import type { Tournament } from "@/domain/types/tournament"
import { useRawTournament } from "@/data/tournament/useRawTournament"

export interface AwardRow {
  key: string
  icon: Component
  label: string
  teamId: string
  /** Set for a player's award; the team is then his. */
  playerName?: string
  detail: string
}

export interface PitchSlot {
  position: PlayerPosition
  name: string
  teamId: string
  rating: number
}

export function useTournamentAwards(
  getTournament: () => Tournament | undefined,
  getTeams: () => Team[]
) {
  const { t } = useI18n()
  const rawOf = useRawTournament()
  const playersStore = usePlayersStore()

  const awards = computed<TournamentAwards | null>(() => {
    const tr = rawOf(getTournament())
    return tr ? computeAwards(tr) : null
  })

  const teamName = (id: string) => getTeams().find((tm) => tm.id === id)?.name ?? ""
  const playerName = (id: string) => playersStore.byId(id)?.name ?? ""

  const rows = computed<AwardRow[]>(() => {
    const a = awards.value
    const tr = getTournament()
    if (!a || !tr) return []
    const out: AwardRow[] = []
    if (a.championId)
      out.push({
        key: "champion",
        icon: Trophy,
        label: t("awards.champion"),
        teamId: a.championId,
        detail: t("tournament.header.season", { n: tr.season }),
      })
    if (a.bestAttack)
      out.push({
        key: "attack",
        icon: Flame,
        label: t("awards.bestAttack"),
        teamId: a.bestAttack.teamId,
        detail: t("awards.goals", { n: a.bestAttack.value }),
      })
    if (a.bestDefence)
      out.push({
        key: "defence",
        icon: Shield,
        label: t("awards.bestDefence"),
        teamId: a.bestDefence.teamId,
        detail: t("awards.concededPerMatch", { n: a.bestDefence.value.toFixed(2) }),
      })
    if (a.biggestWin)
      out.push({
        key: "biggestWin",
        icon: Zap,
        label: t("awards.biggestWin"),
        teamId: a.biggestWin.winnerId,
        detail: t("awards.winOver", {
          score: `${a.biggestWin.winnerGoals}–${a.biggestWin.loserGoals}`,
          team: teamName(a.biggestWin.loserId),
        }),
      })
    if (a.fairPlay)
      out.push({
        key: "fairPlay",
        icon: HeartHandshake,
        label: t("awards.fairPlay"),
        teamId: a.fairPlay.teamId,
        detail: t("awards.cards", { yellow: a.fairPlay.yellow, red: a.fairPlay.red }),
      })
    const player = (
      key: string,
      icon: Component,
      label: string,
      p: PlayerAward,
      detail: string
    ) => {
      const name = playerName(p.playerId)
      // A player deleted since has no name left to show.
      if (name) out.push({ key, icon, label, teamId: p.teamId, playerName: name, detail })
    }
    if (a.topScorer)
      player(
        "topScorer",
        Goal,
        t("awards.topScorer"),
        a.topScorer,
        t("awards.goals", { n: a.topScorer.value })
      )
    if (a.bestPlayer)
      player(
        "bestPlayer",
        Star,
        t("awards.bestPlayer"),
        a.bestPlayer,
        t("awards.rating", { n: a.bestPlayer.value.toFixed(1) })
      )
    if (a.goldenGlove)
      player(
        "goldenGlove",
        Hand,
        t("awards.goldenGlove"),
        a.goldenGlove,
        t("awards.cleanSheets", { n: a.goldenGlove.value })
      )
    return out
  })

  const pitch = computed<PitchSlot[]>(() =>
    (awards.value?.teamOfTournament ?? []).flatMap((s) => {
      const name = playerName(s.playerId)
      return name ? [{ position: s.position, name, teamId: s.teamId, rating: s.rating }] : []
    })
  )

  return { awards, rows, pitch }
}
