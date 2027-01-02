<script setup lang="ts">
import { useI18n } from "vue-i18n"
import { onMounted, onUnmounted, watch } from "vue"
import {
  DialogRoot,
  DialogPortal,
  DialogOverlay,
  DialogContent,
  DialogTitle,
  VisuallyHidden,
} from "reka-ui"
import { dialogState, resolveDialog } from "@/shared/composables/useDialog"
import { useHaptic } from "@/shared/composables/useHaptic"
import { useBackHandler } from "@/shared/composables/useBackStack"

const { t } = useI18n()
const { tap: hapticTap, warning: hapticWarning } = useHaptic()

function confirm() {
  // Dangerous dialogs already buzzed the warning on open; the tap itself is just a commit.
  hapticTap()
  resolveDialog(true)
}

function cancel() {
  hapticTap()
  resolveDialog(false)
}

function onKeydown(e: KeyboardEvent) {
  if (!dialogState.visible) return
  if (e.key === "Enter") resolveDialog(true)
}

// Back answers the dialog the way tapping past it does.
useBackHandler(
  () => resolveDialog(dialogState.dismissValue),
  () => dialogState.visible
)

onMounted(() => window.addEventListener("keydown", onKeydown))
onUnmounted(() => window.removeEventListener("keydown", onKeydown))

/** The moment a destructive confirm appears, not just when it's tapped. */
watch(
  () => dialogState.visible,
  (visible) => {
    if (visible && dialogState.dangerous) hapticWarning()
  }
)
</script>

<template>
  <DialogRoot
    :open="dialogState.visible"
    @update:open="(v) => !v && resolveDialog(dialogState.dismissValue)"
  >
    <DialogPortal>
      <DialogOverlay class="dialog-backdrop" />
      <DialogContent class="dialog-card" :aria-describedby="undefined">
        <VisuallyHidden as-child>
          <DialogTitle>{{ dialogState.type === "alert" ? "Alert" : "Confirm" }}</DialogTitle>
        </VisuallyHidden>
        <p class="dialog-msg" :class="{ 'dialog-msg--noted': dialogState.note }">
          {{ dialogState.message }}
        </p>
        <p v-if="dialogState.note" class="dialog-note">{{ dialogState.note }}</p>
        <div class="dialog-actions">
          <button v-if="dialogState.type === 'confirm'" class="dialog-cancel" @click="cancel">
            {{ dialogState.cancelLabel || t("common.cancel") }}
          </button>
          <button
            :class="[
              'dialog-confirm',
              { 'dialog-confirm--danger': dialogState.type !== 'alert' && dialogState.dangerous },
            ]"
            @click="confirm"
          >
            {{ dialogState.confirmLabel }}
          </button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>

<style scoped>
.dialog-backdrop {
  position: fixed;
  inset: 0;
  z-index: var(--z-toast);
  background: var(--scrim);
}

.dialog-card {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: var(--z-toast);
  width: min(340px, calc(100vw - 2 * var(--sp-4)));
  padding: var(--sp-5) var(--sp-4) var(--sp-4);
  border-radius: 24px;
  background: var(--surface);
  box-shadow: var(--shadow-lg);
  text-align: center;
}

.dialog-msg {
  margin: 0 0 var(--sp-5);
  white-space: pre-line;
  font-size: var(--fs-md);
  font-weight: 600;
  line-height: 1.4;
  color: var(--text);
}
.dialog-msg--noted {
  margin-bottom: var(--sp-2);
}
.dialog-note {
  margin: 0 0 var(--sp-5);
  font-size: var(--fs-sm);
  line-height: 1.4;
  color: var(--text-muted);
}

.dialog-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
}
.dialog-actions > button {
  flex: 1;
  justify-content: center;
  min-height: var(--control-lg);
  padding: var(--sp-2) var(--sp-3);
  border: none;
  border-radius: var(--radius-pill);
  background: var(--fill-1);
  color: var(--text);
  font-size: var(--fs-base);
  font-weight: 600;
}
/* Qualified by the container so they outrank the plain button rule above. */
.dialog-actions > .dialog-confirm {
  background: var(--accent);
  color: var(--on-accent);
}
.dialog-actions > .dialog-confirm--danger {
  background: var(--danger);
  color: var(--on-accent);
}
.dialog-actions > button:hover {
  box-shadow: none;
  filter: brightness(0.94);
}

/* ── Transitions ─────────────────────────────────────────── */
@keyframes dialog-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes dialog-fade-out {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

.dialog-backdrop[data-state="open"] {
  animation: dialog-fade-in 0.18s ease both;
}
.dialog-backdrop[data-state="closed"] {
  animation: dialog-fade-out 0.18s ease both;
}

@keyframes dialog-scale-in {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.9);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}
@keyframes dialog-scale-out {
  from {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
  to {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.95);
  }
}

.dialog-card[data-state="open"] {
  animation: dialog-scale-in 0.18s cubic-bezier(0.34, 1.4, 0.64, 1) both;
}
.dialog-card[data-state="closed"] {
  animation: dialog-scale-out 0.14s ease both;
}
</style>
