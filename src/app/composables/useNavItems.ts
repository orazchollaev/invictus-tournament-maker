import type { Component } from "vue"
import { Trophy, Users, UserRound, History, Settings } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { useNavActive } from "./useNavActive"

/** The main sections, shared by the header tabs (desktop) and the bottom bar (phones). */
export function useNavItems() {
  const { t } = useI18n()
  const { isNavActive } = useNavActive()

  const items: { to: string; also?: string[]; icon: Component; label: () => string }[] = [
    { to: "/tournaments", icon: Trophy, label: () => t("nav.tournaments") },
    { to: "/teams", icon: Users, label: () => t("nav.teams") },
    { to: "/players", icon: UserRound, label: () => t("nav.players") },
    { to: "/history", icon: History, label: () => t("nav.history") },
    { to: "/settings", also: ["/market"], icon: Settings, label: () => t("nav.settings") },
  ]

  function isActive(item: (typeof items)[number]) {
    return isNavActive(item.to) || !!item.also?.some(isNavActive)
  }

  return { items, isActive }
}
