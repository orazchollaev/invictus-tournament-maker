<script setup lang="ts">
/** The touchline, on TeamDetailPage: who is in charge, the shape he plays and
 * how he sets the side up. Tapping the row edits it. */
import { computed, ref } from "vue"
import { useI18n } from "vue-i18n"
import { AppCard, AppIcon, AppListItem, AppPowerBadge } from "@/shared/ui"
import { ClipboardList, UserPlus, ChevronRight } from "@lucide/vue"
import { useTeamsStore } from "@/data/teams/store"
import CoachFormModal from "./CoachFormModal.vue"

const props = defineProps<{ teamId: string }>()

const { t } = useI18n()
const store = useTeamsStore()

const team = computed(() => store.teams.find((tm) => tm.id === props.teamId))
const coach = computed(() => team.value?.coach)

const showForm = ref(false)
</script>

<template>
  <AppCard v-if="team" :title="t('coach.title')">
    <div class="t-list-group">
      <AppListItem
        :title="coach?.name ?? t('coach.appoint')"
        :subtitle="
          coach ? `${coach.formation} · ${t(`coach.styles.${coach.style}`)}` : t('coach.empty')
        "
        :lead-icon="coach ? ClipboardList : UserPlus"
        @open="showForm = true"
      >
        <template #trail>
          <AppPowerBadge v-if="coach" :value="coach.power" :color="team.color" />
          <AppIcon v-else :icon="ChevronRight" size="sm" />
        </template>
      </AppListItem>
    </div>

    <CoachFormModal v-if="showForm" :team="team" @close="showForm = false" />
  </AppCard>
</template>
