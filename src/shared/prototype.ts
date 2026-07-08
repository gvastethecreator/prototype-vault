export type PrototypeStatus =
  | 'active'
  | 'answered'
  | 'blocked'
  | 'stale'
  | 'unknown'

export type PrototypeView = 'preview' | 'notes' | 'calendar' | 'review' | 'graph'

export interface PrototypeLocalState {
  favorite?: boolean
  hidden?: boolean
  review?: boolean
  archiveCandidate?: boolean
  note?: string
}

export interface PrototypeEntry {
  id: string
  title: string
  slug: string
  category: string
  status: PrototypeStatus
  tags: string[]
  views: string[]
  model?: string
  date?: string
  question?: string
  proof?: string
  run?: string
  url?: string
  root: string
  dir: string
  relativePath: string
  readmePath?: string
  indexPath?: string
  packagePath?: string
  mtimeMs: number
  localState: PrototypeLocalState
}

export interface PrototypeSummary {
  total: number
  visible: number
  active: number
  review: number
  blocked: number
  stale: number
  roots: string[]
}

export interface PrototypeGraphNode {
  id: string
  title: string
  category: string
  status: PrototypeStatus
  reason: string
}

export interface PrototypeGraphEdge {
  from: string
  to: string
  reason: string
}

export interface PrototypeGraph {
  selectedId: string
  nodes: PrototypeGraphNode[]
  edges: PrototypeGraphEdge[]
}
