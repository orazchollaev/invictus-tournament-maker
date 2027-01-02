<script setup lang="ts">
/**
 * The top row of every detail page, so they all read as the same kind of
 * screen: back · (optional crest or avatar) · title over a muted subtitle ·
 * actions.
 *
 * With `colors` (a tournament's or a team's, see shared/constants) it is a
 * coloured field instead: back and actions on top, the name large below them.
 *
 * Slots:
 *   title     — replaces the title when the page edits it in place.
 *   lead      — a small crest/avatar before the title.
 *   subtitle  — replaces the `subtitle` text when it needs markup (a season
 *               picker, a team badge).
 *   actions   — buttons on the right; a ⋯ AppMenu goes last.
 *   tabs      — the page's AppTabs, inside the coloured field.
 */
import { ArrowLeft } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import type { ColorVars } from "@/shared/constants/tournamentColors"
import AppButton from "./AppButton.vue"
import AppIcon from "./AppIcon.vue"

defineProps<{
  title: string
  subtitle?: string
  colors?: ColorVars
  /** Folds everything but the tabs away (see useCollapseOnScroll). */
  collapsed?: boolean
}>()

const emit = defineEmits<{ back: [] }>()

const { t } = useI18n()
</script>

<template>
  <header
    class="page-header"
    :class="{ 'page-header--color': colors, 'page-header--collapsed': collapsed }"
    :style="colors"
  >
    <div class="page-header-row" :inert="collapsed">
      <AppButton icon-only :aria-label="t('common.back')" @click="emit('back')">
        <AppIcon :icon="ArrowLeft" size="md" />
      </AppButton>

      <div class="page-header-main">
        <div v-if="$slots.lead" class="page-header-lead">
          <slot name="lead" />
        </div>

        <div class="page-header-identity">
          <slot name="title">
            <h1 class="page-header-title">{{ title }}</h1>
          </slot>
          <div v-if="$slots.subtitle || subtitle" class="page-header-subtitle">
            <slot name="subtitle">{{ subtitle }}</slot>
          </div>
        </div>
      </div>

      <div v-if="$slots.actions" class="page-header-actions">
        <slot name="actions" />
      </div>
    </div>

    <div v-if="$slots.tabs" class="page-header-tabs">
      <slot name="tabs" />
    </div>
  </header>
</template>

<style scoped>
.page-header {
  margin-bottom: var(--sp-3);
}

.page-header-row {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}

.page-header-main {
  display: flex;
  flex: 1;
  align-items: center;
  gap: var(--sp-2);
  min-width: 0;
}

.page-header-lead {
  display: flex;
  flex-shrink: 0;
}

.page-header-identity {
  flex: 1;
  min-width: 0;
}

.page-header-title {
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: var(--fs-md);
  font-weight: 800;
  letter-spacing: -0.01em;
  line-height: 1.25;
}

.page-header-subtitle {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  font-size: var(--fs-xs);
  color: var(--text-muted);
}

.page-header-actions {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  flex-shrink: 0;
}

/* The app's own tokens, re-pointed at the page's colours, so whatever a page
   puts in the slots follows without rules of its own. */
.page-header--color {
  --surface: transparent;
  --crest-ring: var(--t-ink);
  --text: var(--t-ink);
  --text-muted: var(--t-ink);
  --border: transparent;
  --accent: var(--t-accent);
  --accent-hover: var(--t-accent);
  --accent-subtle: color-mix(in srgb, var(--t-ink) 14%, transparent);
  --on-accent: var(--t-accent-ink);
  --gold-text: var(--t-ink);
  display: grid;
  grid-template-rows: 1fr;
  grid-template-columns: minmax(0, 1fr);
  overflow: hidden;
  border-radius: var(--radius-lg);
  background: var(--t-color);
  color: var(--t-ink);
}
.page-header--color .page-header-row {
  flex-wrap: wrap;
  min-height: 0;
  overflow: hidden;
  padding: var(--sp-2) var(--sp-4) var(--sp-4);
}
.page-header--color:has(.page-header-tabs) {
  grid-template-rows: 1fr auto;
  transition: grid-template-rows var(--dur) var(--ease);
}
.page-header--color:has(.page-header-tabs) .page-header-row {
  padding-bottom: var(--sp-2);
  transition: padding var(--dur) var(--ease);
}
.page-header--color.page-header--collapsed {
  grid-template-rows: 0fr auto;
}
.page-header--color.page-header--collapsed .page-header-row {
  padding-block: 0;
}
/* Lines the arrow up with the name under it. */
.page-header--color .page-header-row > .btn {
  margin-inline-start: calc(var(--sp-2) * -1);
}
.page-header--color .page-header-actions {
  margin-inline-start: auto;
}
.page-header--color .page-header-main {
  order: 1;
  flex-basis: 100%;
  gap: var(--sp-3);
}
.page-header--color .page-header-title {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  white-space: normal;
  overflow-wrap: anywhere;
  font-size: 30px;
  letter-spacing: -0.02em;
  line-height: 1.15;
}
.page-header--color .page-header-subtitle {
  gap: var(--sp-2);
  margin-top: var(--sp-1);
  font-size: var(--fs-base);
  font-weight: 500;
}

.page-header-tabs :deep(.tabs) {
  gap: 0;
  margin: 0;
  padding: 0 var(--sp-1);
  border-radius: 0;
  background: none;
}
.page-header-tabs :deep(.phase-tab) {
  flex: none;
  padding: var(--sp-3);
  border-radius: 0;
  font-size: var(--fs-base);
}
.page-header-tabs :deep(.phase-tab[data-state="active"]) {
  box-shadow: inset 0 -4px var(--t-accent);
}

/* Edge to edge on a phone, over the page's own padding. */
@media (max-width: 600px) {
  .page-header--color {
    margin: calc(var(--sp-2) * -1) calc(var(--sp-2) * -1) var(--sp-3);
    border-radius: 0;
  }
  .page-header--color:has(.page-header-tabs) {
    margin-bottom: 0;
  }
}
</style>
