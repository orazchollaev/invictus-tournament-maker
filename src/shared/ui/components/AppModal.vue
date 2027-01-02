<script setup lang="ts">
import { useI18n } from "vue-i18n"
import { onUnmounted, ref } from "vue"
import {
  DialogRoot,
  DialogPortal,
  DialogOverlay,
  DialogContent,
  DialogTitle,
  DialogClose,
  VisuallyHidden,
} from "reka-ui"
import { X } from "@lucide/vue"
import { useBackHandler } from "@/shared/composables/useBackStack"

const props = withDefaults(
  defineProps<{
    title?: string
    width?: string
    zIndex?: number
    flush?: boolean
    /** Set false when a stray tap outside must not throw away work in progress.
     *  Also ignores focus moving outside, which is how a popup or extension window
     *  that hands focus back would otherwise dismiss it. */
    dismissOnOutsideClick?: boolean
    /** Set false to hide the close button and ignore Escape — for a panel
     *  whose in-progress state must not be walked away from (a live match
     *  in charge of the user, say), only left through its own controls. */
    closable?: boolean
  }>(),
  {
    zIndex: 200,
    flush: false,
    dismissOnOutsideClick: true,
    closable: true,
  }
)

const emit = defineEmits<{ close: [] }>()

const { t } = useI18n()

const closing = ref(false)

/**
 * `close` reports only after the exit animation has run, so there is a window
 * where the timer is armed and the modal can still be torn down under it — a
 * route change, or a parent whose `v-if` flipped. Firing `@close` then runs the
 * parent's handler for a modal that is already gone, which is how a freshly
 * reopened one gets closed again by its predecessor's timer.
 */
let closeTimer: ReturnType<typeof setTimeout> | null = null

/**
 * `then` runs once the exit animation is over, just before `close` is emitted.
 * A button that confirms something and dismisses the modal passes its action
 * here instead of flipping the parent's `v-if` itself, which would unmount the
 * modal on the spot and skip the animation.
 */
function close(then?: () => void) {
  if (closing.value) return
  closing.value = true
  closeTimer = setTimeout(() => {
    closeTimer = null
    then?.()
    emit("close")
  }, 220)
}

onUnmounted(() => {
  if (closeTimer !== null) clearTimeout(closeTimer)
})

// Back closes the drawer like its close button; one that cannot be closed
// that way still takes the press, so it does not leave the page underneath.
useBackHandler(() => {
  if (props.closable) close()
})

defineExpose({ close })
</script>

<template>
  <DialogRoot :open="true" @update:open="(v) => !v && close()">
    <DialogPortal>
      <DialogOverlay class="drawer-backdrop" :class="{ closing }" :style="{ zIndex }" />
      <DialogContent
        class="drawer"
        :class="{ closing }"
        :style="{ zIndex, ...(width ? { width } : {}) }"
        :aria-describedby="undefined"
        @escape-key-down="(e: Event) => (props.closable ? close() : e.preventDefault())"
        @pointer-down-outside="
          (e: Event) => (props.dismissOnOutsideClick ? close() : e.preventDefault())
        "
        @interact-outside="(e: Event) => !props.dismissOnOutsideClick && e.preventDefault()"
      >
        <div class="drawer-header">
          <DialogTitle v-if="$slots.title" as-child>
            <slot name="title" />
          </DialogTitle>
          <DialogTitle v-else-if="title" as-child>
            <span class="drawer-title">{{ title }}</span>
          </DialogTitle>
          <VisuallyHidden v-else as-child>
            <DialogTitle>{{ title }}</DialogTitle>
          </VisuallyHidden>
          <DialogClose v-if="closable" class="drawer-close" :aria-label="t('common.close')">
            <X :size="18" />
          </DialogClose>
        </div>

        <div class="drawer-body" :class="{ 'drawer-body--flush': flush }">
          <slot />
        </div>

        <div v-if="$slots.footer" class="drawer-footer">
          <slot name="footer" />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
@keyframes backdrop-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes backdrop-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

@keyframes drawer-in {
  from {
    transform: translateX(calc(100% * var(--dir-x)));
  }
  to {
    transform: translateX(0);
  }
}

@keyframes drawer-out {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(calc(100% * var(--dir-x)));
  }
}

.drawer-backdrop {
  position: fixed;
  inset: 0;
  background: var(--scrim);
  animation: backdrop-in 0.18s ease both;
}

.drawer-backdrop.closing {
  animation: backdrop-out 0.22s ease both;
}

.drawer {
  position: fixed;
  top: 0;
  inset-inline-end: 0;
  background: var(--bg);
  box-shadow: var(--shadow-lg);
  width: 420px;
  max-width: 100vw;
  height: 100%;
  display: flex;
  flex-direction: column;
  padding-top: var(--safe-top);
  animation: drawer-in 0.25s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.drawer.closing {
  animation: drawer-out 0.22s cubic-bezier(0.4, 0, 1, 1) both;
}

/* The drawer is a page of its own: a large title on the grey ground, white cards under it. */
.drawer-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-2);
  padding: var(--sp-3) var(--sp-4) var(--sp-2);
  flex-shrink: 0;
}

.drawer-title {
  min-width: 0;
  font-size: var(--fs-lg);
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.2;
}

.drawer-close {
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

.drawer-close:hover {
  background: var(--fill-2);
}

.drawer-body {
  padding: 14px;
  overflow-y: auto;
  flex: 1;
}

.drawer-body--flush {
  padding: 0;
}

.drawer-footer {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-3) 14px calc(var(--sp-3) + var(--safe-bottom));
  border-top: 1px solid var(--border-light);
  background: var(--surface);
  flex-shrink: 0;
}

/* The way out of a window is a full-size pill; the main one takes the free width. */
.drawer-footer :deep(.btn) {
  --size: var(--control-lg);
  border-radius: var(--radius-pill);
  font-size: var(--fs-base);
}
.drawer-footer :deep(.btn--filled) {
  flex: 1;
}
.drawer-footer :deep(.btn--outlined) {
  border-color: transparent;
  background: var(--fill-1);
}

@media (min-width: 601px) {
  .drawer {
    border-start-start-radius: 24px;
    border-end-start-radius: 24px;
    overflow: hidden;
  }
}

@media (max-width: 600px) {
  /* Over the width a caller asked for: a phone has no room for a strip beside the drawer. */
  .drawer {
    width: 100vw !important;
    max-width: 100vw;
  }
  .drawer-body:not(.drawer-body--flush) {
    padding: 12px;
  }
}

/* The hit area is a full tap target. */
.drawer-close::after {
  content: "";
  position: absolute;
  inset: 50% auto auto 50%;
  width: max(100%, var(--tap-min));
  height: max(100%, var(--tap-min));
  transform: translate(-50%, -50%);
}
</style>
