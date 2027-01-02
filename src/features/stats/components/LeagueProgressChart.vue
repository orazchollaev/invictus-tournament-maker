<script setup lang="ts">
/**
 * A table's season as lines: one team picked out in the accent, the others a
 * quiet grey behind it. Thirty lines in thirty kits could not be told apart.
 */
import { useI18n } from "vue-i18n"
import { ref, watch, onMounted, onBeforeUnmount, computed } from "vue"
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  LinearScale,
  CategoryScale,
  Tooltip,
} from "chart.js"
import type { ChartConfiguration, Plugin } from "chart.js"
import type { League } from "@/domain/types/tournament"
import type { Team } from "@/domain/types/team"
import { useLeagueProgress, type ProgressMode } from "../composables/useLeagueProgress"
import { teamAbbr } from "@/features/teams/composables/useTeamLookup"
import { useManagedTeamId } from "@/features/teams/composables/useManagedTeam"
import { AppButtonGroup, AppCard, AppChips } from "@/shared/ui"

const props = defineProps<{
  league: League
  teams: Team[]
  title?: string
}>()

const { t } = useI18n()
const managedId = useManagedTeamId()

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Tooltip)

const mode = ref<ProgressMode>("position")

const modeOptions = computed(() => [
  { value: "position", label: t("progressChart.position") },
  { value: "points", label: t("progressChart.points") },
])

const canvasRef = ref<HTMLCanvasElement | null>(null)
let chart: Chart<"line", (number | null)[], string> | null = null

const { labels, datasets, hasData } = useLeagueProgress(
  () => props.league,
  () => props.teams,
  () => mode.value
)

/** In table order, which is also the order people look a team up in. */
const choices = computed(() => {
  const named = new Map(datasets.value.map((ds) => [ds.teamId, ds.name]))
  return props.league.standings.flatMap(({ teamId }) => {
    const label = named.get(teamId)
    return label ? [{ value: teamId, label }] : []
  })
})

const picked = ref("")
/** The user's pick, else the side they manage, else the leader. */
const highlighted = computed({
  get: () =>
    [picked.value, managedId.value].find((id) => choices.value.some((c) => c.value === id)) ??
    choices.value[0]?.value ??
    "",
  set: (id: string) => (picked.value = id),
})

/** Weeks nobody has played yet would only squeeze the ones that were. */
const playedWeeks = computed(() => {
  const data = datasets.value[0]?.data ?? []
  return data.reduce<number>((last, v, i) => (v === null ? last : i + 1), 0)
})

function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

/** The highlighted team's short name at the end of its line. */
const endLabel: Plugin<"line"> = {
  id: "endLabel",
  afterDatasetsDraw(c) {
    const index = datasets.value.findIndex((ds) => ds.teamId === highlighted.value)
    const point = c.getDatasetMeta(index)?.data.at(-1)
    const team = props.teams.find((x) => x.id === highlighted.value)
    if (!point || !team) return
    c.ctx.save()
    c.ctx.font = `700 12px ${cssVar("--font-ui")}`
    c.ctx.fillStyle = cssVar("--text")
    c.ctx.textBaseline = "middle"
    c.ctx.fillText(teamAbbr(team), point.x + 9, point.y)
    c.ctx.restore()
  },
}

function config(): ChartConfiguration<"line", (number | null)[], string> {
  const isPosition = mode.value === "position"
  const weeks = playedWeeks.value
  const accent = cssVar("--accent")
  const quiet = cssVar("--border")
  const ticks = { font: { size: 11 }, color: cssVar("--text-muted") }

  return {
    type: "line",
    data: {
      labels: labels.value.slice(0, weeks),
      datasets: datasets.value.map((ds) => {
        const on = ds.teamId === highlighted.value
        return {
          label: ds.name,
          data: ds.data.slice(0, weeks),
          borderColor: on ? accent : quiet,
          backgroundColor: on ? accent : quiet,
          borderWidth: on ? 3 : 1.5,
          // Drawn last, over the others; a single week is a dot, not a line.
          order: on ? 0 : 1,
          pointRadius: weeks === 1 ? 3 : 0,
          pointHoverRadius: on ? 5 : 0,
          spanGaps: true,
          clip: false as const,
        }
      }),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: "index", intersect: false },
      layout: { padding: { top: 8, bottom: 4, left: 4, right: 62 } },
      plugins: {
        tooltip: {
          displayColors: false,
          filter: (item) => datasets.value[item.datasetIndex]?.teamId === highlighted.value,
          callbacks: {
            label: (item) =>
              isPosition
                ? `${item.dataset.label}: ${item.raw}.`
                : `${item.dataset.label}: ${item.raw} ${t("progressChart.pts")}`,
          },
        },
      },
      scales: {
        x: {
          ticks: { ...ticks, maxRotation: 0, autoSkipPadding: 24 },
          grid: { display: false },
          border: { display: false },
        },
        y: {
          reverse: isPosition,
          min: isPosition ? 1 : 0,
          max: isPosition ? Math.max(2, datasets.value.length) : undefined,
          ticks: { ...ticks, precision: 0, maxTicksLimit: 5 },
          grid: { color: cssVar("--border-light") },
          border: { display: false },
        },
      },
    },
    plugins: [endLabel],
  }
}

function draw() {
  if (!canvasRef.value || !hasData.value) return
  const next = config()
  if (!chart) {
    chart = new Chart(canvasRef.value, next)
    return
  }
  chart.data = next.data
  chart.options = next.options!
  chart.update("none")
}

onMounted(draw)
onBeforeUnmount(() => {
  chart?.destroy()
  chart = null
})

watch([labels, datasets, mode, highlighted], draw, { flush: "post" })
</script>

<template>
  <AppCard v-if="hasData" :title="title ?? t('progressChart.title')">
    <template #actions>
      <AppButtonGroup v-model="mode" :options="modeOptions" size="xs" />
    </template>
    <div class="canvas-wrap">
      <canvas ref="canvasRef" role="img" :aria-label="title ?? t('progressChart.title')" />
    </div>
    <AppChips
      v-model="highlighted"
      class="teams no-swipe"
      :options="choices"
      :label="t('common.team')"
    />
  </AppCard>
</template>

<style scoped>
.canvas-wrap {
  height: 260px;
  padding: 0 var(--sp-3);
}
.teams {
  padding: var(--sp-2) var(--card-x, var(--sp-4)) var(--sp-4);
}
</style>
