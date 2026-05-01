'use client'

import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
} from 'reactflow'
import 'reactflow/dist/style.css'
import type { MindmapNode, MindmapEdge } from '@/types'

interface Props {
  nodes: MindmapNode[]
  edges: MindmapEdge[]
}

const nodeStyle = {
  background: '#eef2ff',
  border: '1px solid #c7d2fe',
  borderRadius: '12px',
  padding: '8px 16px',
  fontSize: '13px',
  fontWeight: 500,
  color: '#3730a3',
}

const rootNodeStyle = {
  ...nodeStyle,
  background: '#4f46e5',
  border: '2px solid #4338ca',
  color: '#ffffff',
  fontSize: '15px',
  fontWeight: 700,
}

export function MindmapView({ nodes: initialNodes, edges: initialEdges }: Props) {
  const rfNodes: Node[] = initialNodes.map(n => ({
    ...n,
    style: n.type === 'root' ? rootNodeStyle : nodeStyle,
  }))

  const rfEdges: Edge[] = initialEdges.map(e => ({
    ...e,
    style: { stroke: '#a5b4fc', strokeWidth: 2 },
    animated: false,
  }))

  const [nodes, , onNodesChange] = useNodesState(rfNodes)
  const [edges, , onEdgesChange] = useEdgesState(rfEdges)

  return (
    <div className="w-full h-[600px] bg-white rounded-2xl border border-stone-200 overflow-hidden">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        fitView
        attributionPosition="bottom-right"
      >
        <Background color="#e0e7ff" gap={20} />
        <Controls />
        <MiniMap
          nodeColor={n => n.type === 'root' ? '#4f46e5' : '#a5b4fc'}
          maskColor="rgba(255,255,255,0.5)"
        />
      </ReactFlow>
    </div>
  )
}
