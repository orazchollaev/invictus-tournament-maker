<script setup lang="ts">
/**
 * Centred dialog on desktop, bottom sheet on phones — the family
 * `MatchScoreModal` and `LiveMatchModal` were each hand-rolling on raw
 * `DialogRoot`. `AppModal` is the other family: a drawer that slides in from
 * the side. Pick this one for anything transient the user acts on and
 * dismisses; pick `AppModal` for a panel they work inside.
 *
 * The shell only: backdrop, panel, header and the close-animation timing.
 * The body is yours — the slot lands directly in the panel so your own
 * layout element stays a flex child, not a wrapped one.
 *
 * Size and stacking are props rather than CSS custom properties because the
 * backdrop and the panel are siblings: a property set on one would never
 * reach the other.
 *
 * The panel never grows past the screen. When the content is taller, the
 * panel itself scrolls with the header and footer pinned, so a sheet whose
 * body has no scroll of its own still fits a short phone.
 */
import { computed, onUnmounted, ref } from "vue"
import { DialogRoot, DialogPortal, DialogOverlay, DialogContent, DialogTitle } from "reka-ui"
import { X } from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { useBackHandler } from "@/shared/composables/useBackStack"

const props = withDefaults(
  defineProps<{
    title?: string
    subtitle?: string
    /** Set false when a stray tap outside must not throw away work in progress. */
    dismissOnOutsideClick?: boolean
    /** Steps above --z-modal. Raise it for a sheet opened from another sheet. */
    layer?: number
    /** Backdrop opacity. */
    dim?: number
    width?: string
    maxHeight?: string
    /** Height cap once the panel has become a bottom sheet. */
    maxHeightMobile?: string
  }>(),
  { dismissOnOutsideClick: true, layer: 10, dim: 0.5 }
)

const emit = defineEmits<{ close: [] }>()

defineOptions({ inheritAttrs: false })

const { t } = useI18n()
const closing = ref(false)

const backdropStyle = computed(() => ({
  zIndex: "calc(var(--z-modal) + " + props.layer + ")",
  background: "rgba(32, 33, 34, " + props.dim + ")",
}))

const panelStyle = computed(() => ({
  zIndex: "calc(var(--z-modal) + " + (props.layer + 1) + ")",
  "--sheet-width": props.width,
  "--sheet-max-height": props.maxHeight,
  "--sheet-max-height-mobile": props.maxHeightMobile,
}))

/**
 * Runs the exit animation, then reports. Callers that need to know *why* it
 * closed park that intent before calling this and read it back in `@close`.
 */
let closeTimer: ReturnType<typeof setTimeout> | null = null

function close(then?: () => void) {
  if (closing.value) return
  closing.value = true
  closeTimer = setTimeout(() => {
    closeTimer = null
    then?.()
    emit("close")
  }, 180)
}

// Torn down mid-animation (a route change, a parent's `v-if`), the pending
// report would land on a parent that has already moved on — see AppModal for
// the same guard and the reasoning behind it.
onUnmounted(() => {
  if (closeTimer !== null) clearTimeout(closeTimer)
})

useBackHandler(() => close())

defineExpose({ close })
</script>

<template>
  <DialogRoot :open="true" @update:open="(v) => !v && close()">
    <DialogPortal>
      <DialogOverlay class="sheet-backdrop" :class="{ closing }" :style="backdropStyle" />
      <DialogContent
        class="sheet"
        :class="{ closing }"
        :aria-describedby="undefined"
        v-bind="$attrs"
        :style="panelStyle"
        @escape-key-down="close()"
        @pointer-down-outside="(e: Event) => (dismissOnOutsideClick ? close() : e.preventDefault())"
      >
        <div class="sheet-header">
          <DialogTitle as-child>
            <slot name="title">
              <span class="sheet-title">
                {{ title }}
                <span v-if="subtitle" class="sheet-subtitle">{{ subtitle }}</span>
              </span>
            </slot>
          </DialogTitle>
          <button class="sheet-close" :aria-label="t('common.close')" @click="close()">
            <X :size="18" />
          </button>
        </div>

        <slot />

        <div v-if="$slots.footer" class="sheet-footer">
          <slot name="footer" />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
@keyframes sheet-backdrop-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes sheet-backdrop-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}
@keyframes sheet-dialog-in {
  from {
    opacity: 0;
    transform: translate(-50%, -46%);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%);
  }
}
@keyframes sheet-dialog-out {
  from {
    opacity: 1;
    transform: translate(-50%, -50%);
  }
  to {
    opacity: 0;
    transform: translate(-50%, -46%);
  }
}
@keyframes sheet-slide-in {
  from {
    transform: translateY(100%);
  }
  to {
    transform: translateY(0);
  }
}
@keyframes sheet-slide-out {
  from {
    transform: translateY(0);
  }
  to {
    transform: translateY(100%);
  }
}

.sheet-backdrop {
  position: fixed;
  inset: 0;
  animation: sheet-backdrop-in 0.16s ease both;
}
.sheet-backdrop.closing {
  animation: sheet-backdrop-out 0.18s ease both;
}

.sheet {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: var(--sheet-width, min(400px, calc(100vw - 2 * var(--sp-4))));
  max-height: var(--sheet-max-height, calc(var(--vh-full) - 2 * var(--sp-4)));
  background: var(--surface);
  border-radius: 24px;
  box-shadow: var(--shadow-lg);
  display: flex;
  flex-direction: column;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  animation: sheet-dialog-in 0.18s var(--ease) both;
}
.sheet.closing {
  animation: sheet-dialog-out 0.18s var(--ease) both;
}

.sheet-header {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-3) var(--sp-3) var(--sp-2) var(--sp-4);
  background: var(--surface);
  flex-shrink: 0;
  position: sticky;
  top: 0;
  z-index: 1;
}

.sheet-footer {
  flex-shrink: 0;
  position: sticky;
  bottom: 0;
  z-index: 1;
  background: var(--surface);
}

.sheet-title {
  min-width: 0;
  font-size: var(--fs-lg);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: var(--sp-2);
}

.sheet-subtitle {
  font-size: var(--fs-sm);
  font-weight: 500;
  letter-spacing: 0;
  color: var(--text-muted);
}

.sheet-close {
  position: relative;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: var(--control);
  height: var(--control);
  margin-inline-start: auto;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--fill-1);
  color: var(--text);
  cursor: pointer;
  transition: background var(--dur-fast);
}
.sheet-close:hover {
  background: var(--fill-2);
}

.sheet-close::after {
  content: "";
  position: absolute;
  inset: -4px;
}

/* The way out of a window is a full-size pill; the main one takes the free width. */
.sheet-footer :deep(.btn) {
  --size: var(--control-lg);
  border-radius: var(--radius-pill);
  font-size: var(--fs-base);
}
.sheet-footer :deep(.btn--filled) {
  flex: 1;
}
.sheet-footer :deep(.btn--outlined) {
  border-color: transparent;
  background: var(--fill-1);
}

@media (max-width: 600px) {
  .sheet {
    top: auto;
    bottom: 0;
    inset-inline-start: 0;
    transform: none;
    width: 100vw;
    max-width: 100vw;
    max-height: var(
      --sheet-max-height-mobile,
      calc(var(--vh-full) - var(--safe-top) - var(--sp-4))
    );
    border-radius: 24px 24px 0 0;
    animation: sheet-slide-in 0.22s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .sheet.closing {
    animation: sheet-slide-out 0.18s cubic-bezier(0.4, 0, 1, 1) both;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sheet,
  .sheet.closing,
  .sheet-backdrop,
  .sheet-backdrop.closing {
    animation: none;
  }
}
</style>
