<script setup lang="ts">
import { useNavItems } from "@/app/composables/useNavItems"

const { items, isActive } = useNavItems()
</script>

<template>
  <nav class="mobile-nav">
    <RouterLink
      v-for="item in items"
      :key="item.to"
      :to="item.to"
      class="mobile-nav-item"
      :class="{ 'router-link-active': isActive(item) }"
      :aria-current="isActive(item) ? 'page' : undefined"
    >
      <component :is="item.icon" :size="22" :stroke-width="isActive(item) ? 2.4 : 1.8" />
      <span class="mobile-nav-label">{{ item.label() }}</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
/* The navigation below 800px; wider screens use the tabs in AppHeader. A bar
   along the bottom edge: an icon over its name, the open one in the accent
   under a short line on the bar's edge. */
.mobile-nav {
  position: fixed;
  inset: auto 0 0;
  z-index: var(--z-mobile-nav);
  display: flex;
  padding: 0 calc(var(--safe-right) + var(--sp-1)) var(--safe-bottom)
    calc(var(--safe-left) + var(--sp-1));
  border-top: 1px solid var(--border);
  background: var(--surface);
}

.mobile-nav-item {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-width: 0;
  height: calc(var(--mobile-nav-height) - 1px);
  color: var(--text-muted);
  text-decoration: none;
  -webkit-tap-highlight-color: transparent;
}
.mobile-nav-item:hover {
  text-decoration: none;
}
.mobile-nav-item.router-link-active {
  color: var(--accent);
}
.mobile-nav-item:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -3px;
}

.mobile-nav-item::before {
  content: "";
  position: absolute;
  top: -1px;
  width: 44px;
  height: 4px;
  background: var(--accent);
  transform: scaleX(0);
  transition: transform var(--dur-fast) var(--ease);
}
.mobile-nav-item.router-link-active::before {
  transform: none;
}

.mobile-nav-label {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 11px;
  font-weight: 600;
}

@media (min-width: 800px) {
  .mobile-nav {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mobile-nav-item::before {
    transition: none;
  }
}
</style>
