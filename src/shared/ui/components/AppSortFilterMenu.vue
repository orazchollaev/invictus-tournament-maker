<script setup lang="ts" generic="T extends string">
/**
 * Generic sort-filter button: an icon trigger that opens a panel with a
 * sort-key choice and, once a non-default key is active, an asc/desc choice.
 *
 * Built on reka-ui Popover + RadioGroup rather than DropdownMenu — picking
 * an option doesn't close the panel, so flipping key and direction (or
 * changing your mind) doesn't mean reopening it every time.
 *
 * A page that filters on something else as well as sorting puts that in the
 * `lead` slot and reports it through `extraActive` so the trigger dot still
 * tells the truth -- that is what PlayersFilterMenu does with its team
 * picker.
 */
import { computed, ref, type Component } from "vue"
import { useI18n } from "vue-i18n"
import AppButton from "./AppButton.vue"
import AppIcon from "./AppIcon.vue"
import { useBackHandler } from "@/shared/composables/useBackStack"
import {
  PopoverRoot,
  PopoverTrigger,
  PopoverPortal,
  PopoverContent,
  RadioGroupRoot,
  RadioGroupItem,
  RadioGroupIndicator,
} from "reka-ui"
import { ArrowDown, ArrowUp, ListFilter, Check } from "@lucide/vue"

const props = defineProps<{
  sortOptions: { value: T; label: string }[]
  /** sortKey value that means "no explicit sort" — hides the asc/desc section. Defaults to "default". */
  defaultValue?: T
  /** Set when the `lead` slot holds an active filter, so the trigger dot lights up. */
  extraActive?: boolean
  /** Heading above the sort options. Worth setting once the panel holds more than one section. */
  sortLabel?: string
  /** Overrides the panel's min-width — a lead section usually needs more room. */
  width?: string
  /**
   * False when each sort key already has its one natural direction (e.g. a
   * server-side "newest" / "most downloaded"): the asc/desc section is hidden.
   */
  directional?: boolean
  /** List/grid choice, at the foot of the panel. Pass it together with `v-model:view`. */
  viewOptions?: { value: string; label: string; icon: Component }[]
}>()

const sortKey = defineModel<T>("sortKey", { required: true })
const sortAsc = defineModel<boolean>("sortAsc", { required: true })
const view = defineModel<string>("view")

const { t } = useI18n()

const defaultVal = computed(() => props.defaultValue ?? ("default" as T))
const open = ref(false)
useBackHandler(
  () => (open.value = false),
  () => open.value
)

const filterActive = computed(() => sortKey.value !== defaultVal.value || !!props.extraActive)

function onSortSelect(key: unknown) {
  if (typeof key !== "string" || sortKey.value === (key as T)) return
  sortKey.value = key as T
  sortAsc.value = key === "name"
}

function onDirSelect(dir: unknown) {
  if (dir !== "asc" && dir !== "desc") return
  sortAsc.value = dir === "asc"
}
</script>

<template>
  <PopoverRoot v-model:open="open">
    <PopoverTrigger as-child>
      <AppButton
        type="button"
        icon-only
        size="md"
        :variant="filterActive ? 'tonal' : 'outlined'"
        :title="t('common.filter')"
        class="filter-trigger"
      >
        <AppIcon :icon="ListFilter" size="xs" />
        <span v-if="filterActive" class="filter-dot" />
      </AppButton>
    </PopoverTrigger>
    <PopoverPortal>
      <PopoverContent
        class="sort-filter-menu"
        align="end"
        :side-offset="6"
        :style="width ? { width } : undefined"
      >
        <template v-if="$slots.lead">
          <slot name="lead" />
          <div class="sort-filter-sep" />
        </template>

        <p v-if="sortLabel" class="sort-filter-label">{{ sortLabel }}</p>

        <RadioGroupRoot
          :model-value="sortKey"
          class="sort-filter-group"
          @update:model-value="onSortSelect"
        >
          <RadioGroupItem
            v-for="opt in sortOptions"
            :key="opt.value"
            class="sort-filter-item"
            :value="opt.value"
          >
            {{ opt.label }}
            <RadioGroupIndicator class="sort-filter-item-check">
              <AppIcon :icon="Check" size="xs" />
            </RadioGroupIndicator>
          </RadioGroupItem>
        </RadioGroupRoot>

        <template v-if="filterActive && directional !== false">
          <div class="sort-filter-sep" />
          <RadioGroupRoot
            :model-value="sortAsc ? 'asc' : 'desc'"
            class="sort-filter-group"
            @update:model-value="onDirSelect"
          >
            <RadioGroupItem class="sort-filter-item" value="asc">
              <AppIcon :icon="ArrowUp" size="xs" class="sort-filter-item-icon" />
              {{ t("teams.sortAsc") }}
              <RadioGroupIndicator class="sort-filter-item-check">
                <AppIcon :icon="Check" size="xs" />
              </RadioGroupIndicator>
            </RadioGroupItem>
            <RadioGroupItem class="sort-filter-item" value="desc">
              <AppIcon :icon="ArrowDown" size="xs" class="sort-filter-item-icon" />
              {{ t("teams.sortDesc") }}
              <RadioGroupIndicator class="sort-filter-item-check">
                <AppIcon :icon="Check" size="xs" />
              </RadioGroupIndicator>
            </RadioGroupItem>
          </RadioGroupRoot>
        </template>

        <template v-if="viewOptions">
          <div class="sort-filter-sep" />
          <RadioGroupRoot v-model="view" class="sort-filter-group">
            <RadioGroupItem
              v-for="opt in viewOptions"
              :key="opt.value"
              class="sort-filter-item"
              :value="opt.value"
            >
              <AppIcon :icon="opt.icon" size="xs" class="sort-filter-item-icon" />
              {{ opt.label }}
              <RadioGroupIndicator class="sort-filter-item-check">
                <AppIcon :icon="Check" size="xs" />
              </RadioGroupIndicator>
            </RadioGroupItem>
          </RadioGroupRoot>
        </template>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>

<style scoped>
.filter-trigger {
  position: relative;
  flex-shrink: 0;
}

.filter-dot {
  position: absolute;
  top: 4px;
  inset-inline-end: 4px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
}
</style>

<!-- Unscoped: PopoverPortal teleports content to <body>, past scoped-attr propagation. -->
<style>
/* Same floating, outline-free card as the select menu. */
.sort-filter-menu {
  z-index: 1000;
  min-width: 168px;
  padding: var(--sp-1);
  background: color-mix(in srgb, var(--surface) 96%, transparent);
  border: 1px solid transparent;
  border-radius: 14px;
  box-shadow: var(--elev-3);
}

.sort-filter-label {
  margin: 0 0 var(--sp-1);
  padding: 0 var(--sp-1);
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--text-muted);
}

.sort-filter-group {
  display: flex;
  flex-direction: column;
}

.sort-filter-item {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  width: 100%;
  padding: var(--sp-2) var(--sp-3);
  border: none;
  border-radius: 8px;
  background: transparent;
  font-size: var(--fs-base);
  font-weight: 400;
  font-family: var(--font-ui);
  color: var(--text);
  cursor: pointer;
  outline: none;
  user-select: none;
  text-align: start;
}

.sort-filter-item:hover,
.sort-filter-item:active {
  background: var(--bg-hover);
}

.sort-filter-item[data-state="checked"] {
  color: var(--accent);
}

.sort-filter-item-icon {
  color: var(--text-muted);
  flex-shrink: 0;
}
.sort-filter-item[data-state="checked"] .sort-filter-item-icon {
  color: var(--accent);
}

.sort-filter-item-check {
  margin-inline-start: auto;
  display: flex;
  color: var(--accent);
  flex-shrink: 0;
}

.sort-filter-sep {
  height: 1px;
  margin: var(--sp-1) calc(var(--sp-1) * -1);
  background: var(--border-light);
}

.sort-filter-menu[data-state="open"] {
  animation: sort-filter-menu-in 0.14s ease-out both;
}
.sort-filter-menu[data-state="closed"] {
  animation: sort-filter-menu-out 0.1s ease-in both;
}

@keyframes sort-filter-menu-in {
  from {
    opacity: 0;
    transform: translateY(-4px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
@keyframes sort-filter-menu-out {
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
  .sort-filter-menu[data-state="open"],
  .sort-filter-menu[data-state="closed"] {
    animation: none;
  }
}
</style>
