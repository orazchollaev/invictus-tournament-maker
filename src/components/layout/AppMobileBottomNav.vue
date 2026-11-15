<script setup lang="ts">
import type { Component } from "vue"
import { Trophy, Users, UserRound, History, Settings } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { useNavActive } from "@/composables/useNavActive"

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
</script>

<template>
  <nav class="mobile-nav">
    <RouterLink
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      :aria-label="item.label()"
      :title="item.label()"
      class="mobile-nav-item"
      :class="{ 'router-link-active': isActive(item) }"
    >
      <span class="mobile-nav-pill">
        <component :is="item.icon" :size="24" class="mobile-nav-icon" />
      </span>
    </RouterLink>
  </nav>
</template>

<style scoped>
/* Mobile first: the bottom bar is the navigation on every screen size.
   An icon-only bar floating above the bottom edge: a solid capsule on the
   surface colour with a hairline edge and a soft cast shadow. The open tab
   sits in a round accent-filled wrapper that pops in from the centre —
   transform and opacity only, no blur, so it stays cheap to paint on
   Android WebView. */
@media all {
  .mobile-nav {
    display: flex;
    position: fixed;
    left: calc(var(--safe-left) + var(--sp-3));
    right: calc(var(--safe-right) + var(--sp-3));
    bottom: calc(var(--safe-bottom) + var(--mobile-nav-gap));
    z-index: var(--z-mobile-nav);
    height: var(--mobile-nav-height);
    padding: 0 var(--sp-1);
    border: 1px solid var(--border-light);
    border-radius: var(--radius-pill);
    background: var(--surface);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
  }

  .mobile-nav-item {
    flex: 1;
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--text-muted);
    text-decoration: none;
    -webkit-tap-highlight-color: transparent;
    transition: color var(--dur-fast) var(--ease);
  }

  .mobile-nav-item:hover {
    text-decoration: none;
  }

  .mobile-nav-pill {
    position: relative;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
  }

  .mobile-nav-pill::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 4px 12px color-mix(in srgb, var(--accent) 35%, transparent);
    opacity: 0;
    transform: scale(0.5);
    transition:
      transform var(--dur) cubic-bezier(0.2, 0.9, 0.3, 1.3),
      opacity var(--dur-fast) var(--ease);
  }

  .mobile-nav-item:active .mobile-nav-pill::before {
    opacity: 0.25;
    transform: scale(0.85);
  }

  .mobile-nav-item.router-link-active {
    color: var(--on-accent);
  }

  .mobile-nav-item.router-link-active .mobile-nav-pill::before {
    opacity: 1;
    transform: scale(1);
  }

  .mobile-nav-icon {
    position: relative;
    flex-shrink: 0;
    stroke-width: 1.9;
  }

  .mobile-nav-item.router-link-active .mobile-nav-icon {
    stroke-width: 2.2;
  }

  [data-theme="dark"] .mobile-nav {
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);
  }
}

@media (prefers-reduced-motion: reduce) {
  .mobile-nav-pill::before {
    transition: none;
  }
}
</style>
