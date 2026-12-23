<script setup lang="ts">
import { useRouter } from "vue-router"
import {
  Users,
  UserRound,
  Trophy,
  Play,
  BarChart3,
  History,
  Settings,
  Shuffle,
  TrendingUp,
  Scale,
  Award,
  CalendarDays,
  ClipboardList,
  Link2,
  Target,
} from "@lucide/vue"
import { useI18n } from "vue-i18n"
import { AppCard, AppPageHeader } from "@/components/ui"

const { t } = useI18n()
const router = useRouter()

// Steps added with a feature keep their text next to the feature's own strings.
const STEPS: { key: string; icon: typeof Users; title?: string; desc?: string }[] = [
  { key: "teams", icon: Users },
  { key: "players", icon: UserRound },
  { key: "create", icon: Trophy },
  { key: "drawRules", icon: Scale, title: "drawRules.guideTitle", desc: "drawRules.guideDesc" },
  { key: "redraw", icon: Shuffle, title: "redraw.guideTitle", desc: "redraw.guideDesc" },
  { key: "play", icon: Play },
  { key: "manager", icon: ClipboardList, title: "manager.settings.title" },
  { key: "predictions", icon: Target, title: "predictions.tab" },
  { key: "ranking", icon: TrendingUp, title: "ranking.guideTitle", desc: "ranking.guideDesc" },
  { key: "simulate", icon: BarChart3 },
  { key: "awards", icon: Award, title: "awards.guideTitle", desc: "awards.guideDesc" },
  { key: "seasons", icon: History },
  { key: "links", icon: Link2, title: "links.title" },
  { key: "calendar", icon: CalendarDays, title: "calendar.title" },
  { key: "settings", icon: Settings },
]
</script>

<template>
  <div class="page">
    <AppPageHeader :title="t('guide.title')" @back="router.back()" />

    <AppCard>
      <p class="intro">{{ t("guide.intro") }}</p>

      <ol class="steps">
        <li v-for="(step, i) in STEPS" :key="step.key" class="step">
          <div class="step-num">{{ i + 1 }}</div>
          <div class="step-body">
            <div class="step-title">
              <component :is="step.icon" :size="16" class="step-icon" />
              {{ t(step.title ?? `guide.steps.${step.key}.title`) }}
            </div>
            <p class="step-desc">{{ t(step.desc ?? `guide.steps.${step.key}.desc`) }}</p>
          </div>
        </li>
      </ol>

      <template #footer>
        <p class="outro">{{ t("guide.outro") }}</p>
      </template>
    </AppCard>
  </div>
</template>

<style scoped>
.intro {
  margin: 0;
  padding: var(--sp-4);
  color: var(--text-muted);
  font-size: var(--fs-base);
  line-height: 1.55;
}

/* One grouped list: steps are rows split by hairlines, not separate cards. */
.steps {
  list-style: none;
  margin: 0;
  padding: 0;
}
.step {
  display: flex;
  gap: var(--sp-3);
  padding: var(--sp-3) var(--sp-4);
  border-top: 1px solid var(--border-light);
}
.step-num {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-pill);
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  color: var(--accent);
  font-size: var(--fs-sm);
  font-weight: 700;
}
.step-body {
  min-width: 0;
}
.step-title {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  font-size: var(--fs-md);
  font-weight: 600;
  color: var(--text);
  margin-bottom: var(--sp-1);
}
.step-icon {
  flex-shrink: 0;
  color: var(--accent);
}
.step-desc {
  margin: 0;
  font-size: var(--fs-sm);
  line-height: 1.55;
  color: var(--text-muted);
}

.outro {
  margin: 0;
  font-size: var(--fs-sm);
  color: var(--text-muted);
}

@media (max-width: 600px) {
  .intro,
  .step {
    padding-inline: var(--sp-3);
  }
}
</style>
