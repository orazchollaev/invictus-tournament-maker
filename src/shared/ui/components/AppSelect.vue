<script lang="ts">
/** Shape every option must satisfy; callers may add fields for the slots to draw. */
export interface AppSelectOption<V extends string> {
  value: V
  label: string
}
</script>

<script
  setup
  lang="ts"
  generic="T extends string, O extends AppSelectOption<T> = AppSelectOption<T>"
>
/**
 * Single-select dropdown (reka-ui Select).
 *
 * Plain by default. Set `searchable` for a list long enough that scanning it
 * is work, and pass richer option objects with the `option` / `value` slots
 * when a row needs more than a label — that is how TeamSelect draws a badge
 * per team without rebuilding the control.
 *
 * Combobox was tried for the searchable case and rejected: its input only
 * opens the list on keyboard input, which reads as a broken dropdown.
 */
import { computed, ref } from "vue"
import {
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectIcon,
  SelectPortal,
  SelectContent,
  SelectViewport,
  SelectItem,
  SelectItemText,
  SelectItemIndicator,
} from "reka-ui"
import { ChevronDown, ChevronsUpDown, Check } from "@lucide/vue"
import AppIcon from "./AppIcon.vue"
import AppSearchInput from "./AppSearchInput.vue"
import { useBackHandler } from "@/shared/composables/useBackStack"

const props = withDefaults(
  defineProps<{
    options: O[]
    placeholder?: string
    /** Adds a search box inside the popup that filters options by label. */
    searchable?: boolean
    searchPlaceholder?: string
    /** Shown when a search matches nothing. */
    emptyText?: string
    /** "sm" trims the trigger and every popup row — a tab-strip-style picker
     *  (round/matchday select) rather than a form field. */
    size?: "sm" | "md"
    /** A tall rounded picker that heads a list, instead of a form field. */
    pill?: boolean
  }>(),
  { size: "md" }
)

const model = defineModel<T>({ required: true })

const search = ref("")

const selectedOption = computed(() => props.options.find((o) => o.value === model.value))

const visibleOptions = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return props.options
  return props.options.filter((o) => o.label.toLowerCase().includes(q))
})

// Search state belongs to the popup, not the field — drop it on close so it
// starts fresh instead of silently hiding options on reopen.
function onOpenChange(open: boolean) {
  if (!open) search.value = ""
}

const open = ref(false)
useBackHandler(
  () => (open.value = false),
  () => open.value
)
</script>

<template>
  <SelectRoot v-model="model" v-model:open="open" @update:open="onOpenChange">
    <SelectTrigger
      class="asel-trigger"
      :class="{ 'asel-trigger--sm': size === 'sm', 'asel-trigger--pill': pill }"
    >
      <SelectValue class="asel-value" :placeholder="placeholder">
        <slot v-if="$slots.value" name="value" :option="selectedOption" />
      </SelectValue>
      <SelectIcon class="asel-icon">
        <AppIcon :icon="pill ? ChevronsUpDown : ChevronDown" :size="pill ? 'md' : 'xs'" />
      </SelectIcon>
    </SelectTrigger>
    <SelectPortal>
      <SelectContent
        class="asel-content"
        :class="{ 'asel-content--searchable': searchable, 'asel-content--sm': size === 'sm' }"
        :side-offset="4"
        position="popper"
      >
        <div v-if="searchable" class="asel-search-wrap" @keydown.stop @pointerdown.stop>
          <AppSearchInput v-model="search" size="sm" :placeholder="searchPlaceholder" />
        </div>
        <SelectViewport class="asel-viewport">
          <SelectItem
            v-for="opt in visibleOptions"
            :key="opt.value"
            :value="opt.value"
            class="asel-item"
          >
            <SelectItemText>
              <slot v-if="$slots.option" name="option" :option="opt" />
              <template v-else>{{ opt.label }}</template>
            </SelectItemText>
            <SelectItemIndicator class="asel-item-check">
              <AppIcon :icon="Check" size="xs" />
            </SelectItemIndicator>
          </SelectItem>
          <p v-if="searchable && !visibleOptions.length" class="empty-inline">
            {{ emptyText }}
          </p>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>

<style scoped>
.asel-trigger {
  display: flex;
  align-items: center;
  width: 100%;
  gap: var(--sp-2);
  min-height: var(--control);
  padding: var(--sp-1) var(--sp-3);
  border: 1px solid transparent;
  border-radius: var(--radius);
  background: var(--fill-1);
  font-size: var(--fs-md);
  font-weight: 400;
  font-family: var(--font-ui);
  color: var(--text);
  cursor: pointer;
  transition:
    border-color var(--dur-fast) var(--ease),
    box-shadow var(--dur-fast) var(--ease);
}
.asel-trigger:focus-visible {
  outline: none;
  border-color: var(--accent);
  background: var(--surface);
  box-shadow: var(--focus-ring);
}

.asel-trigger--sm {
  min-height: var(--control-sm);
  padding: 0 var(--sp-2);
  font-size: var(--fs-sm);
}

.asel-trigger--pill {
  min-height: 44px;
  padding: 0 14px;
  border-radius: var(--radius-pill);
  font-size: var(--fs-base);
  font-weight: 600;
}

.asel-value {
  flex: 1;
  min-width: 0;
  text-align: start;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.asel-icon {
  display: flex;
  flex-shrink: 0;
  color: color-mix(in srgb, var(--text-muted) 70%, transparent);
}
</style>

<!-- Unscoped: SelectPortal teleports content to <body>, past scoped-attr propagation. -->
<style>
/* A floating menu: no outline, heavy blur, tight rows. */
.asel-content {
  /* Above any sheet/modal layer (AppSheet/AppModal top out around
     var(--z-modal) + a few dozen) — a dropdown always opens on top of
     whatever it was triggered from, however deep that is stacked. */
  z-index: 2000;
  width: var(--reka-select-trigger-width);
  max-height: 280px;
  padding: var(--sp-1);
  background: color-mix(in srgb, var(--surface) 96%, transparent);
  border: 1px solid transparent;
  border-radius: 14px;
  box-shadow: var(--elev-3);
  overflow: hidden;
}

.asel-content--searchable {
  display: flex;
  flex-direction: column;
}

.asel-search-wrap {
  padding: var(--sp-1);
  flex-shrink: 0;
}

.asel-viewport {
  overflow-y: auto;
}

.asel-item {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-2) var(--sp-3);
  border-radius: 8px;
  font-size: var(--fs-base);
  font-weight: 400;
  color: var(--text);
  cursor: pointer;
  outline: none;
  user-select: none;
}

.asel-item[data-highlighted] {
  background: var(--bg-hover);
}

.asel-item[data-state="checked"] {
  color: var(--accent);
  font-weight: 500;
}

.asel-item-check {
  margin-inline-start: auto;
  display: flex;
  color: var(--accent);
  flex-shrink: 0;
}

/* size="sm" — a tab-strip-style picker, not a form field. */
.asel-content--sm .asel-item {
  padding: var(--sp-1) var(--sp-2);
  font-size: var(--fs-xs);
}

.asel-content[data-state="open"] {
  animation: asel-content-in 0.14s ease-out both;
}
.asel-content[data-state="closed"] {
  animation: asel-content-out 0.1s ease-in both;
}

@keyframes asel-content-in {
  from {
    opacity: 0;
    transform: translateY(-4px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
@keyframes asel-content-out {
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(-4px) scale(0.97);
  }
}

@media (prefers-reduced-motion: reduce) {
  .asel-content[data-state="open"],
  .asel-content[data-state="closed"] {
    animation: none;
  }
}
</style>
