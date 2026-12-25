<script setup lang="ts">
/**
 * First-launch walkthrough: three short steps, swipeable, then out of the way
 * for good (settings.onboardingSeen). Deliberately not a route, so there is
 * nothing to deep-link into and the back button leaves the app like on any
 * root page.
 *
 * Only the words swipe. The cup behind them stays put and moves on with each
 * step, so the three read as one tournament rather than three pictures.
 */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { AppButton, AppSwipeView } from "@/components/ui"
import { useSettingsStore } from "@/modules/settings/store"
import { OnboardingCup } from "./onboarding"

const { t } = useI18n()
const settings = useSettingsStore()

const STEPS = ["build", "squad", "play"] as const
type Step = (typeof STEPS)[number]

const current = ref<Step>("build")
const index = computed(() => STEPS.indexOf(current.value))
const isLast = computed(() => index.value === STEPS.length - 1)

function finish() {
  settings.onboardingSeen = true
}

function next() {
  if (isLast.value) finish()
  else current.value = STEPS[index.value + 1]
}
</script>

<template>
  <div class="ob" role="dialog" aria-modal="true" :aria-label="t('onboarding.label')">
    <div class="ob-top">
      <img src="/logo/invictus-logo.webp" alt="Invictus" class="ob-logo" />
      <AppButton v-if="!isLast" variant="text" size="md" class="ob-skip" @click="finish">
        {{ t("onboarding.skip") }}
      </AppButton>
    </div>

    <div class="ob-stage">
      <div class="ob-cup">
        <OnboardingCup :step="index" />
      </div>
      <!-- Covers the cup as well, so a swipe anywhere on the stage works. -->
      <AppSwipeView v-model="current" :tabs="STEPS" :gap="48">
        <template #default="{ tab }">
          <div class="ob-copy">
            <h1 class="ob-title">{{ t(`onboarding.${tab}.title`) }}</h1>
            <p class="ob-desc">{{ t(`onboarding.${tab}.desc`) }}</p>
          </div>
        </template>
      </AppSwipeView>
    </div>

    <AppButton variant="filled" size="md" block class="ob-next" @click="next">
      {{ isLast ? t("onboarding.start") : t("onboarding.next") }}
    </AppButton>
  </div>
</template>

<style scoped>
.ob {
  /* Fixed, so every title starts at the same height whatever its text runs to. */
  --copy-h: 192px;
  position: fixed;
  inset: 0;
  z-index: var(--z-modal);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: calc(var(--safe-top) + var(--sp-4)) var(--sp-5) calc(var(--safe-bottom) + var(--sp-5));
  background: var(--bg);
  color: var(--text);
  overflow: hidden;
}

.ob-top,
.ob-stage,
.ob-next {
  width: min(400px, 100%);
}

.ob-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 44px;
}

.ob-logo {
  height: 36px;
  width: auto;
  object-fit: contain;
  border-radius: 4px;
}

/* Lines the word up with the edge of the column, not the button's padding. */
.ob-skip {
  min-height: var(--tap-min);
  margin-inline-end: calc(var(--sp-4) * -1);
}

.ob-stage {
  position: relative;
  flex: 1;
  min-height: 0;
}

.ob-cup {
  position: absolute;
  inset: var(--sp-5) 0 calc(var(--copy-h) + var(--sp-5));
}

.ob-copy {
  position: absolute;
  inset: auto 0 0;
  height: var(--copy-h);
}

.ob-title {
  font-size: var(--fs-2xl);
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.ob-desc {
  margin-top: var(--sp-3);
  font-size: var(--fs-md);
  line-height: 1.5;
  color: color-mix(in srgb, var(--text) 68%, transparent);
}

.ob-next {
  min-height: 50px;
  font-size: var(--fs-md);
}

/* A phone on its side has no room for both; the words are the part to keep. */
@media (max-height: 460px) {
  .ob-cup {
    display: none;
  }
}
</style>
