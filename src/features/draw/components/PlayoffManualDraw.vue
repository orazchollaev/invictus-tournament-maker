<script setup lang="ts">
import { ref, computed } from "vue"
import { useI18n } from "vue-i18n"
import { AppButton } from "@/shared/ui"
import type { Team } from "@/domain/types/team"
import DrawList from "./DrawList.vue"
import type { DrawItem, Qualifier } from "../utils/types"

const props = defineProps<{ qualifiers: Qualifier[]; teams: Team[] }>()
const emit = defineEmits<{
  confirm: [orderedIds: string[]]
  cancel: []
}>()

const { t } = useI18n()

const qualifiers = props.qualifiers
const qualifierById = new Map(qualifiers.map((q) => [q.teamId, q]))
const count = qualifiers.length
const size = Math.pow(2, Math.ceil(Math.log2(Math.max(count, 2))))
const byeCount = size - count
const matchCount = size / 2 - byeCount

const pool = ref<string[]>(qualifiers.map((q) => q.teamId))
const byeList = ref<string[]>([])
const homeLists = ref<string[][]>(Array.from({ length: matchCount }, () => []))
const awayLists = ref<string[][]>(Array.from({ length: matchCount }, () => []))
const armed = ref<string | null>(null)

function resolve(teamId: string): DrawItem {
  const q = qualifierById.get(teamId)!
  const team = props.teams.find((tm) => tm.id === teamId)
  return {
    id: teamId,
    team: team ?? { id: teamId, name: q.teamName, color: "#888" },
    subLabel: q.label,
  }
}

function removeFromAll(id: string) {
  const pi = pool.value.indexOf(id)
  if (pi !== -1) {
    pool.value.splice(pi, 1)
    return
  }
  const bi = byeList.value.indexOf(id)
  if (bi !== -1) {
    byeList.value.splice(bi, 1)
    return
  }
  for (const list of [...homeLists.value, ...awayLists.value]) {
    const i = list.indexOf(id)
    if (i !== -1) {
      list.splice(i, 1)
      return
    }
  }
}

function arm(id: string) {
  armed.value = armed.value === id ? null : id
}

type Target = "pool" | "bye" | { side: "home" | "away"; i: number }

function assignTo(target: Target) {
  const id = armed.value
  if (!id) return
  if (target === "pool") {
    removeFromAll(id)
    pool.value.push(id)
  } else if (target === "bye") {
    if (byeList.value.length >= byeCount) return
    removeFromAll(id)
    byeList.value.push(id)
  } else {
    const list = target.side === "home" ? homeLists.value[target.i] : awayLists.value[target.i]
    if (list.length >= 1) return
    removeFromAll(id)
    list.push(id)
  }
  armed.value = null
}

function unassign(list: string[], id: string) {
  const i = list.indexOf(id)
  if (i !== -1) list.splice(i, 1)
  pool.value.push(id)
  if (armed.value === id) armed.value = null
}

const assignedCount = computed(() => qualifiers.length - pool.value.length)
const complete = computed(
  () =>
    byeList.value.length === byeCount &&
    homeLists.value.every((l) => l.length === 1) &&
    awayLists.value.every((l) => l.length === 1)
)

function confirm() {
  const byeSlots = byeList.value.slice()
  const matchSlots = homeLists.value.map((h, i) => ({
    homeId: h[0] ?? "",
    awayId: awayLists.value[i][0] ?? "",
  }))
  const ids = [...byeSlots, ...matchSlots.flatMap((s) => [s.homeId, s.awayId])]
  emit("confirm", ids)
}
</script>

<template>
  <div class="md-wrap">
    <div class="md-pool">
      <div class="md-pool-head">
        <span>{{ t("manualDraw.poolTitle") }}</span>
        <span class="md-count">{{ pool.length }}</span>
      </div>
      <DrawList
        v-model="pool"
        :capacity="Infinity"
        :resolve="resolve"
        :armed-id="armed"
        :placeholder="t('manualDraw.dropHere')"
        @arm="arm"
        @assign="assignTo('pool')"
      />
    </div>

    <!-- Byes -->
    <div v-if="byeCount > 0" class="md-section">
      <div class="md-label">
        <span>{{ t("manualDraw.byesTitle") }}</span>
        <span class="md-count">{{ byeList.length }}/{{ byeCount }}</span>
      </div>
      <DrawList
        v-model="byeList"
        :capacity="byeCount"
        :resolve="resolve"
        :armed-id="armed"
        :removable="true"
        :placeholder="t('manualDraw.dropHere')"
        class="md-bye-list"
        @arm="arm"
        @remove="(id) => unassign(byeList, id)"
        @assign="assignTo('bye')"
      />
    </div>

    <!-- Matches -->
    <div class="md-section">
      <div v-if="byeCount > 0" class="md-label">{{ t("manualDraw.matches") }}</div>
      <div class="md-matches-grid">
        <div v-for="(_, i) in homeLists" :key="'match-' + i" class="md-card">
          <span class="md-card-num">{{ byeCount + i + 1 }}</span>
          <div class="md-field">
            <span class="md-field-label">{{ t("manualDraw.home") }}</span>
            <DrawList
              v-model="homeLists[i]"
              :capacity="1"
              :resolve="resolve"
              :armed-id="armed"
              :removable="true"
              :placeholder="t('manualDraw.dropHere')"
              @arm="arm"
              @remove="(id) => unassign(homeLists[i], id)"
              @assign="assignTo({ side: 'home', i })"
            />
          </div>
          <span class="md-vs">{{ t("common.vs") }}</span>
          <div class="md-field">
            <span class="md-field-label">{{ t("manualDraw.away") }}</span>
            <DrawList
              v-model="awayLists[i]"
              :capacity="1"
              :resolve="resolve"
              :armed-id="armed"
              :removable="true"
              :placeholder="t('manualDraw.dropHere')"
              @arm="arm"
              @remove="(id) => unassign(awayLists[i], id)"
              @assign="assignTo({ side: 'away', i })"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- Actions -->
    <div class="md-actions">
      <span class="md-progress">
        {{ t("manualDraw.progress", { done: assignedCount, total: qualifiers.length }) }}
      </span>
      <AppButton variant="filled" size="md" :disabled="!complete" @click="confirm">
        {{ t("manualDraw.confirmDraw") }}
      </AppButton>
      <AppButton @click="emit('cancel')">{{ t("common.cancel") }}</AppButton>
    </div>
  </div>
</template>

<style scoped src="./manual-draw.css"></style>
