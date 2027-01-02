<script setup lang="ts">
/**
 * The blueprint canvas: phases as nodes, qualification as the connections
 * between them. Vue Flow owns dragging, panning, zooming and the wiring
 * gestures; everything it reports is forwarded up as an intent, so the graph
 * itself is only ever changed through useCustomPhaseGraph.
 *
 * Edges carry their rank range as the label and open the range editor on
 * click, rather than each being a custom edge component — the label is the
 * whole of an edge's state, so a custom component would exist only to render
 * one line of text.
 */
import { shallowRef, watch } from "vue"
import { useI18n } from "vue-i18n"
import {
  Background,
  Controls,
  VueFlow,
  type Connection,
  type Edge,
  type Node,
  type NodeDragEvent,
} from "@xyflow/vue"
import type { PhaseGraphError } from "@/domain"
import type { PhaseEdge, TournamentPhase } from "@/domain/types/tournament"
import { phaseEdgeLabel } from "../utils/phaseEdgeLabel"
import PhaseNode from "./PhaseNode.vue"
import "@xyflow/vue/style.css"

const props = withDefaults(
  defineProps<{
    phases: TournamentPhase[]
    edges: PhaseEdge[]
    errors: PhaseGraphError[]
    intakeOf: (phaseId: string) => number
    readonly?: boolean
  }>(),
  { readonly: false }
)

const emit = defineEmits<{
  connect: [from: string, to: string]
  move: [phaseId: string, pos: { x: number; y: number }]
  rename: [phaseId: string, name: string]
  configure: [phaseId: string]
  duplicate: [phaseId: string]
  remove: [phaseId: string]
  markFinal: [phaseId: string]
  editEdge: [edgeId: string]
}>()

const { t } = useI18n()

type FlowNode = Node<InstanceType<typeof PhaseNode>["$props"]["data"]>

// Vue Flow only moves and selects what it may write back to, so it gets its own
// copy through v-model, replaced whenever the graph changes.
const nodes = shallowRef<FlowNode[]>([])
const flowEdges = shallowRef<Edge[]>([])

const graphNodes = (): FlowNode[] =>
  props.phases.map((phase) => ({
    id: phase.id,
    type: "phase",
    position: { ...phase.pos },
    draggable: !props.readonly,
    data: {
      phase,
      intake: props.intakeOf(phase.id),
      errors: props.errors.filter((e) => e.phaseId === phase.id),
      readonly: props.readonly,
    },
  }))

/** What the connection says on the canvas — see phaseEdgeLabel. */
function edgeLabel(edge: PhaseEdge): string {
  const source = props.phases.find((p) => p.id === edge.fromPhaseId)
  return phaseEdgeLabel(t, edge, source, source ? props.intakeOf(source.id) : 0)
}

const graphEdges = (): Edge[] =>
  props.edges.map((edge) => ({
    id: edge.id,
    source: edge.fromPhaseId,
    target: edge.toPhaseId,
    label: edgeLabel(edge),
    animated: true,
    // A wide invisible hit path over the 2px line, because tapping the line
    // itself is how you open a connection and a finger is nowhere near that
    // precise. The list under the canvas is the way that needs no aim at all.
    interactionWidth: 36,
    labelShowBg: true,
    labelBgPadding: [6, 4],
    labelBgBorderRadius: 4,
    class: props.errors.some((e) => e.edgeId === edge.id) ? "phase-edge--error" : undefined,
  }))

watch(graphNodes, (next) => (nodes.value = next), { immediate: true })
watch(graphEdges, (next) => (flowEdges.value = next), { immediate: true })

function onConnect(connection: Connection) {
  if (props.readonly) return
  if (!connection.source || !connection.target) return
  emit("connect", connection.source, connection.target)
}

function onNodeDragStop({ node }: NodeDragEvent) {
  emit("move", node.id, node.position)
}
</script>

<template>
  <div class="phase-canvas">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="flowEdges"
      :nodes-connectable="!readonly"
      :nodes-draggable="!readonly"
      :edges-reconnectable="false"
      :zoom-on-double-click="false"
      :min-zoom="0.4"
      :max-zoom="1.6"
      :connect-on-click="!readonly"
      :connection-radius="44"
      fit-view
      @connect="onConnect"
      @node-drag-stop="onNodeDragStop"
      @edge-click="!readonly && emit('editEdge', $event.edge.id)"
    >
      <template #node-phase="nodeProps">
        <PhaseNode
          :data="nodeProps.data"
          @rename="emit('rename', nodeProps.id, $event)"
          @configure="emit('configure', nodeProps.id)"
          @duplicate="emit('duplicate', nodeProps.id)"
          @remove="emit('remove', nodeProps.id)"
          @mark-final="emit('markFinal', nodeProps.id)"
        />
      </template>

      <Background :gap="18" :size="1" />
      <Controls :show-interactive="false" />
    </VueFlow>
  </div>
</template>

<style scoped src="./phases.css"></style>
