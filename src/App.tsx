import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Archive,
  BadgeCheck,
  Box,
  CalendarDays,
  CheckCircle2,
  CircleDashed,
  CircleDot,
  Clock3,
  Cpu,
  ExternalLink,
  EyeOff,
  FileText,
  Folder,
  FolderOpen,
  GitBranch,
  Layers3,
  ListChecks,
  Loader2,
  MoreHorizontal,
  Network,
  RefreshCw,
  Route,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Tags,
  TriangleAlert,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type {
  PrototypeEntry,
  PrototypeGraph,
  PrototypeLocalState,
  PrototypeStatus,
  PrototypeSummary,
  PrototypeView,
} from '@/shared/prototype'

interface PrototypeResponse {
  entries: PrototypeEntry[]
  summary: PrototypeSummary
}

type LoadState = 'idle' | 'loading' | 'error'

interface StatusTone {
  color: string
  label: string
  icon: ReactNode
}

const viewItems: Array<{ value: PrototypeView; label: string; icon: ReactNode }> = [
  { value: 'notes', label: 'Notes', icon: <FileText className="size-3.5" /> },
  { value: 'calendar', label: 'Calendar', icon: <CalendarDays className="size-3.5" /> },
  { value: 'review', label: 'Review', icon: <ListChecks className="size-3.5" /> },
  { value: 'graph', label: 'Graph', icon: <Network className="size-3.5" /> },
]

const graphPositions = [
  { x: 20, y: 24 },
  { x: 80, y: 24 },
  { x: 17, y: 52 },
  { x: 83, y: 52 },
  { x: 28, y: 78 },
  { x: 72, y: 78 },
  { x: 50, y: 15 },
  { x: 50, y: 86 },
]

function App() {
  const [entries, setEntries] = useState<PrototypeEntry[]>([])
  const [summary, setSummary] = useState<PrototypeSummary | null>(null)
  const [selectedId, setSelectedId] = useState<string>('')
  const [query, setQuery] = useState('')
  const [view, setViewState] = useState<PrototypeView>(() => viewFromHash())
  const [loadState, setLoadState] = useState<LoadState>('idle')
  const [graph, setGraph] = useState<PrototypeGraph | null>(null)

  useEffect(() => {
    document.documentElement.classList.add('dark')
    void loadPrototypes()
  }, [])

  useEffect(() => {
    const onHashChange = () => setViewState(viewFromHash())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    if (entries.length && !selectedId) {
      setSelectedId(entries[0].id)
    }
  }, [entries, selectedId])

  useEffect(() => {
    if (view !== 'graph' || !selectedId) return
    void loadGraph(selectedId)
  }, [view, selectedId, entries.length])

  const visibleEntries = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return entries.filter((entry) => {
      if (entry.localState.hidden) return false
      if (!needle) return true
      return [
        entry.title,
        entry.category,
        entry.status,
        entry.model,
        entry.relativePath,
        entry.question,
        entry.tags.join(' '),
      ]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(needle))
    })
  }, [entries, query])

  const selected = entries.find((entry) => entry.id === selectedId) ?? visibleEntries[0]
  const categories = groupCount(visibleEntries, (entry) => entry.category)
  const statuses = groupCount(visibleEntries, (entry) => entry.status)
  const roots = summary?.roots ?? []

  async function loadPrototypes() {
    setLoadState('loading')
    try {
      const response = await fetch('/api/prototypes')
      const data = (await response.json()) as PrototypeResponse
      setEntries(data.entries)
      setSummary(data.summary)
      setSelectedId((current) => current || data.entries[0]?.id || '')
      setLoadState('idle')
    } catch {
      setLoadState('error')
    }
  }

  async function loadGraph(prototypeId: string) {
    const response = await fetch(`/api/graph?prototypeId=${encodeURIComponent(prototypeId)}`)
    setGraph((await response.json()) as PrototypeGraph)
  }

  async function patchState(id: string, patch: PrototypeLocalState) {
    const response = await fetch(
      `/api/prototypes/${encodeURIComponent(id)}/local-state`,
      {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(patch),
      },
    )
    const payload = (await response.json()) as {
      id: string
      localState: PrototypeLocalState
    }
    setEntries((current) =>
      current.map((entry) =>
        entry.id === payload.id ? { ...entry, localState: payload.localState } : entry,
      ),
    )
  }

  function setView(next: PrototypeView) {
    setViewState(next)
    window.history.replaceState(null, '', `#${next}`)
  }

  return (
    <div className="vault-shell grid h-dvh grid-rows-[46px_minmax(0,1fr)_24px] bg-background text-foreground">
      <header className="vault-topbar flex items-center gap-2 border-b px-2">
        <div className="flex w-60 items-center gap-2 px-1">
          <div className="vault-mark">
            <Box className="size-3.5" />
          </div>
          <div className="leading-none">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold">
              Prototype Vault
            </div>
            <div className="text-[10px] text-muted-foreground">auto-discovered local lab</div>
          </div>
        </div>

        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search prototypes"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search prototypes, tags, model..."
            className="h-8 rounded-md border-[1.5px] bg-background/70 pl-7 text-xs"
          />
        </div>

        <Tabs value={view} onValueChange={(value) => setView(value as PrototypeView)}>
          <TabsList className="h-8 border border-border/70 bg-muted/60">
            {viewItems.map((item) => (
              <TabsTrigger key={item.value} value={item.value} className="h-6 px-2 text-xs">
                {item.icon}
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <Button
          variant="outline"
          size="sm"
          onClick={loadPrototypes}
          disabled={loadState === 'loading'}
          className="border-[1.5px] bg-card/80"
        >
          {loadState === 'loading' ? (
            <Loader2 className="size-3.5 animate-spin text-[var(--vault-review)]" />
          ) : (
            <RefreshCw className="size-3.5 text-[var(--vault-active)]" />
          )}
          Scan
        </Button>
      </header>

      <main className="grid min-h-0 grid-cols-[248px_minmax(0,1fr)_306px] gap-2 p-2">
        <aside className="vault-panel min-h-0 overflow-hidden rounded-lg border">
          <PaneHeader
            icon={<FolderOpen className="size-3.5 text-[var(--vault-active)]" />}
            title="Vault"
            count={summary?.visible ?? 0}
          />
          <div className="space-y-4 overflow-auto p-2">
            <RootStrip roots={roots} />
            <FilterGroup title="Status" items={statuses} getIcon={(label) => statusTone(label as PrototypeStatus).icon} />
            <FilterGroup title="Categories" items={categories} getIcon={() => <Folder className="size-3" />} />
            <Separator />
            <div className="grid grid-cols-2 gap-1 text-[11px]">
              <Metric icon={<Layers3 className="size-3.5" />} label="Total" value={summary?.total ?? 0} tone="neutral" />
              <Metric icon={<ShieldCheck className="size-3.5" />} label="Visible" value={summary?.visible ?? 0} tone="active" />
              <Metric icon={<CheckCircle2 className="size-3.5" />} label="Active" value={summary?.active ?? 0} tone="active" />
              <Metric icon={<Sparkles className="size-3.5" />} label="Review" value={summary?.review ?? 0} tone="review" />
            </div>
          </div>
        </aside>

        <section className="vault-stage min-h-0 overflow-hidden rounded-lg border">
          {loadState === 'error' ? (
            <EmptyState
              icon={<TriangleAlert className="size-6 text-[var(--vault-blocked)]" />}
              title="API unavailable"
              detail="Start the browser with bun dev."
            />
          ) : (
            <ActiveView
              entries={visibleEntries}
              graph={graph}
              selectedId={selected?.id}
              view={view}
              onSelect={setSelectedId}
            />
          )}
        </section>

        <aside className="vault-panel min-h-0 overflow-hidden rounded-lg border">
          {selected ? (
            <Inspector entry={selected} onPatch={(patch) => patchState(selected.id, patch)} />
          ) : (
            <EmptyState
              icon={<CircleDashed className="size-6 text-muted-foreground" />}
              title="No prototype selected"
              detail="Scan a root or change filters."
            />
          )}
        </aside>
      </main>

      <footer className="vault-statusbar flex items-center justify-between border-t px-2 text-[10px] text-muted-foreground">
        <span className="truncate">{roots[0] ?? 'No root loaded'}</span>
        <span className="tabular-nums">
          {visibleEntries.length} visible / {entries.length} total
        </span>
      </footer>
    </div>
  )
}

function ActiveView({
  entries,
  graph,
  selectedId,
  view,
  onSelect,
}: {
  entries: PrototypeEntry[]
  graph: PrototypeGraph | null
  selectedId?: string
  view: PrototypeView
  onSelect: (id: string) => void
}) {
  if (!entries.length) {
    return (
      <EmptyState
        icon={<FolderOpen className="size-6 text-[var(--vault-review)]" />}
        title="No prototypes found"
        detail="Add a folder with README.md and index.html."
      />
    )
  }

  if (view === 'calendar') return <CalendarView entries={entries} onSelect={onSelect} />
  if (view === 'review') return <ReviewView entries={entries} onSelect={onSelect} />
  if (view === 'graph') return <GraphView graph={graph} selectedId={selectedId} onSelect={onSelect} />

  return <NotesView entries={entries} selectedId={selectedId} onSelect={onSelect} />
}

function NotesView({
  entries,
  selectedId,
  onSelect,
}: {
  entries: PrototypeEntry[]
  selectedId?: string
  onSelect: (id: string) => void
}) {
  const selected = entries.find((entry) => entry.id === selectedId)

  return (
    <div className="grid h-full grid-cols-[340px_minmax(0,1fr)]">
      <div className="overflow-auto border-r border-border/70 p-2">
        <div className="mb-2 flex items-center justify-between px-1">
          <div>
            <div className="text-[11px] font-semibold">Prototype index</div>
            <div className="text-[10px] text-muted-foreground">folders with runnable signals</div>
          </div>
          <Badge variant="outline" className="gap-1 border-border/70 text-[var(--vault-active)]">
            <Route className="size-3" />
            live
          </Badge>
        </div>
        <div className="space-y-1">
          {entries.map((entry) => (
            <PrototypeRow
              key={entry.id}
              entry={entry}
              selected={selectedId === entry.id}
              onSelect={onSelect}
            />
          ))}
        </div>
      </div>
      <div className="overflow-auto p-4">
        {selected ? (
          <PrototypeNote entry={selected} />
        ) : (
          <EmptyState
            icon={<FileText className="size-6 text-muted-foreground" />}
            title="Select a prototype"
            detail="The README-style preview lands here."
          />
        )}
      </div>
    </div>
  )
}

function PrototypeRow({
  entry,
  selected,
  onSelect,
}: {
  entry: PrototypeEntry
  selected: boolean
  onSelect: (id: string) => void
}) {
  const tone = statusTone(entry.status)
  const proofMissing = !entry.proof
  const flags = [
    entry.localState.favorite ? <Star key="favorite" className="size-3 text-[var(--vault-favorite)]" /> : null,
    entry.localState.review ? <Sparkles key="review" className="size-3 text-[var(--vault-review)]" /> : null,
    entry.localState.hidden ? <EyeOff key="hidden" className="size-3 text-muted-foreground" /> : null,
  ].filter(Boolean)

  return (
    <button
      type="button"
      onClick={() => onSelect(entry.id)}
      className={`prototype-row group flex w-full items-start gap-2 rounded-md border p-2 text-left transition-colors ${
        selected
          ? 'border-border bg-muted/80 text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
          : 'border-transparent hover:border-border/80 hover:bg-muted/45'
      }`}
    >
      <span className="mt-0.5 shrink-0" style={{ color: tone.color }}>
        {tone.icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[12px] font-medium">{entry.title}</span>
          {proofMissing ? <TriangleAlert className="size-3 text-[var(--vault-review)]" /> : null}
          {flags}
        </span>
        <span className="mt-0.5 flex min-w-0 items-center gap-1 text-[10px] text-muted-foreground">
          <Folder className="size-3 shrink-0" />
          <span className="truncate">{entry.relativePath}</span>
        </span>
      </span>
      <StatusBadge status={entry.status} compact />
    </button>
  )
}

function CalendarView({
  entries,
  onSelect,
}: {
  entries: PrototypeEntry[]
  onSelect: (id: string) => void
}) {
  const days = useMemo(() => calendarDays(entries), [entries])
  const monthLabel = new Intl.DateTimeFormat('en', {
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  return (
    <div className="flex h-full flex-col">
      <ViewHeader
        icon={<CalendarDays className="size-4 text-[var(--vault-stale)]" />}
        title={monthLabel}
        detail="Prototype folders grouped by date"
        action={`${entries.length} indexed`}
      />
      <div className="grid h-7 grid-cols-7 border-b border-border/70 bg-muted/30 text-[10px] uppercase text-muted-foreground">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div key={day} className="flex items-center px-2">
            {day}
          </div>
        ))}
      </div>
      <div className="grid flex-1 grid-cols-7 gap-px overflow-hidden bg-border/60 p-px">
        {days.map((day) => (
          <div key={day.key} className="min-h-0 bg-card p-2">
            <div className="mb-2 flex items-center justify-between text-[10px]">
              <span className={day.isCurrentMonth ? 'text-foreground' : 'text-muted-foreground/45'}>
                {day.label}
              </span>
              {day.entries.length ? (
                <span className="rounded-full bg-muted/60 px-1.5 text-[var(--vault-active)]">
                  {day.entries.length}
                </span>
              ) : null}
            </div>
            <div className="space-y-1">
              {day.entries.slice(0, 3).map((entry) => {
                const tone = statusTone(entry.status)
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onSelect(entry.id)}
                    className="group flex w-full items-center gap-1 truncate rounded border border-border/70 bg-muted/35 px-1.5 py-1 text-left text-[10px] hover:bg-muted"
                  >
                    <span className="shrink-0" style={{ color: tone.color }}>
                      {tone.icon}
                    </span>
                    <span className="truncate">{entry.title}</span>
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ReviewView({
  entries,
  onSelect,
}: {
  entries: PrototypeEntry[]
  onSelect: (id: string) => void
}) {
  const groups = [
    {
      title: 'Missing proof',
      detail: 'README has no proof field',
      icon: <TriangleAlert className="size-3.5" />,
      color: 'review',
      items: entries.filter((entry) => !entry.proof),
    },
    {
      title: 'Flagged review',
      detail: 'local browser flag',
      icon: <Sparkles className="size-3.5" />,
      color: 'favorite',
      items: entries.filter((entry) => entry.localState.review),
    },
    {
      title: 'Stale',
      detail: 'safe candidate list',
      icon: <Clock3 className="size-3.5" />,
      color: 'stale',
      items: entries.filter((entry) => entry.status === 'stale'),
    },
  ]

  return (
    <div className="flex h-full flex-col">
      <ViewHeader
        icon={<ListChecks className="size-4 text-[var(--vault-review)]" />}
        title="Review queue"
        detail="Safe local triage; no file moves in v0"
        action="local only"
      />
      <div className="grid min-h-0 flex-1 grid-cols-3 gap-2 p-2">
        {groups.map((group) => (
          <section key={group.title} className="review-column min-h-0 rounded-md border">
            <div className="flex h-12 items-center justify-between border-b border-border/70 px-2">
              <div className="min-w-0">
                <div
                  className="flex items-center gap-1.5 text-xs font-medium"
                  style={{ color: accentColor(group.color) }}
                >
                  {group.icon}
                  {group.title}
                </div>
                <div className="text-[10px] text-muted-foreground">{group.detail}</div>
              </div>
              <Badge variant="outline" className="tabular-nums">
                {group.items.length}
              </Badge>
            </div>
            <div className="space-y-1 overflow-auto p-2">
              {group.items.length ? (
                group.items.map((entry) => {
                  const tone = statusTone(entry.status)
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => onSelect(entry.id)}
                      className="block w-full rounded-md border border-transparent bg-background/30 p-2 text-left text-[11px] hover:border-border hover:bg-muted/50"
                    >
                      <span className="flex items-center gap-1.5 font-medium">
                        <span style={{ color: tone.color }}>{tone.icon}</span>
                        <span className="truncate">{entry.title}</span>
                      </span>
                      <span className="mt-1 block truncate text-muted-foreground">{entry.relativePath}</span>
                    </button>
                  )
                })
              ) : (
                <div className="rounded-md border border-dashed border-border/70 p-3 text-[11px] text-muted-foreground">
                  Nothing here.
                </div>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

function GraphView({
  graph,
  selectedId,
  onSelect,
}: {
  graph: PrototypeGraph | null
  selectedId?: string
  onSelect: (id: string) => void
}) {
  if (!graph) {
    return (
      <EmptyState
        icon={<Network className="size-6 text-[var(--vault-active)]" />}
        title="Loading graph"
        detail="Building relationships from category, tag, and model."
      />
    )
  }

  const selected = graph.nodes.find((node) => node.id === selectedId) ?? graph.nodes[0]
  const related = graph.nodes.filter((node) => node.id !== selected?.id)
  const center = { x: 50, y: 50 }

  return (
    <div className="flex h-full flex-col">
      <ViewHeader
        icon={<Network className="size-4 text-[var(--vault-active)]" />}
        title="Relationship map"
        detail="Why prototypes are close to the selected folder"
        action={`${graph.edges.length} links`}
      />
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
          {related.map((node, index) => {
            const pos = graphPositions[index % graphPositions.length]
            const edge = graph.edges.find((item) => item.to === node.id)
            return (
              <line
                key={`${node.id}-edge`}
                x1={`${center.x}%`}
                y1={`${center.y}%`}
                x2={`${pos.x}%`}
                y2={`${pos.y}%`}
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1.5"
                strokeDasharray={edge?.reason === 'nearby' ? '4 5' : undefined}
              />
            )
          })}
        </svg>
        <div className="absolute left-1/2 top-1/2 z-20 w-72 -translate-x-1/2 -translate-y-1/2">
          {selected ? (
            <GraphNode
              node={selected}
              selected
              onSelect={onSelect}
            />
          ) : null}
        </div>
        {related.map((node, index) => {
          const pos = graphPositions[index % graphPositions.length]
          const edge = graph.edges.find((item) => item.to === node.id)
          return (
            <div
              key={node.id}
              className="absolute z-10 w-56 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            >
              <GraphNode
                node={{ ...node, reason: edge?.reason ?? node.reason }}
                onSelect={onSelect}
              />
            </div>
          )
        })}
        <div className="absolute bottom-3 left-3 flex gap-1.5">
          {['category', 'tag', 'model', 'status', 'nearby'].map((reason) => (
            <Badge
              key={reason}
              variant="outline"
              className="gap-1 border-border/70 bg-background/70 text-[10px]"
            >
              <GitBranch className="size-3 text-muted-foreground" />
              {reason}
            </Badge>
          ))}
        </div>
      </div>
    </div>
  )
}

function GraphNode({
  node,
  selected,
  onSelect,
}: {
  node: { id: string; title: string; category: string; status: PrototypeStatus; reason: string }
  selected?: boolean
  onSelect: (id: string) => void
}) {
  const tone = statusTone(node.status)

  return (
    <button
      type="button"
      onClick={() => onSelect(node.id)}
      className={`graph-node group w-full rounded-lg border p-3 text-left transition-colors ${
        selected ? 'graph-node-selected' : ''
      }`}
    >
      <span className="flex items-center gap-2">
        <span
          className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border/70 bg-background/70"
          style={{ color: tone.color }}
        >
          {selected ? <CircleDot className="size-4" /> : <GitBranch className="size-3.5" />}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-xs font-semibold">{node.title}</span>
          <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">{node.category}</span>
        </span>
      </span>
      <span className="mt-3 inline-flex items-center gap-1 rounded-full border border-border/70 bg-background/60 px-2 py-0.5 text-[10px] text-muted-foreground">
        <Route className="size-3" />
        {reasonLabel(node.reason)}
      </span>
    </button>
  )
}

function Inspector({
  entry,
  onPatch,
}: {
  entry: PrototypeEntry
  onPatch: (patch: PrototypeLocalState) => void
}) {
  const tone = statusTone(entry.status)

  return (
    <div className="flex h-full flex-col">
      <PaneHeader icon={<Tags className="size-3.5 text-[var(--vault-stale)]" />} title="Inspector" />
      <div className="min-h-0 flex-1 space-y-4 overflow-auto p-3">
        <div className="rounded-lg border border-border/70 bg-background/35 p-3">
          <div className="flex items-start gap-2">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-md border border-border/70 bg-muted/50" style={{ color: tone.color }}>
              {tone.icon}
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold">{entry.title}</h2>
              <p className="mt-1 break-all text-[11px] text-muted-foreground">{entry.relativePath}</p>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-[78px_1fr] gap-x-3 gap-y-2 text-[11px]">
          <span className="text-muted-foreground">Status</span>
          <StatusBadge status={entry.status} />
          <span className="text-muted-foreground">Category</span>
          <span>{entry.category}</span>
          <span className="text-muted-foreground">Date</span>
          <span>{entry.date ? formatDate(entry.date) : 'unknown'}</span>
          <span className="text-muted-foreground">Model</span>
          <span>{entry.model ?? 'unknown'}</span>
          <span className="text-muted-foreground">Proof</span>
          <span className="break-all">{entry.proof ?? 'missing'}</span>
        </div>
        <Separator />
        <div className="grid grid-cols-2 gap-2">
          <FlagButton
            active={entry.localState.favorite}
            icon={<Star className="size-3.5" />}
            label="Favorite"
            tone="favorite"
            onClick={() => onPatch({ favorite: !entry.localState.favorite })}
          />
          <FlagButton
            active={entry.localState.review}
            icon={<RefreshCw className="size-3.5" />}
            label="Review"
            tone="review"
            onClick={() => onPatch({ review: !entry.localState.review })}
          />
          <FlagButton
            active={entry.localState.hidden}
            icon={<EyeOff className="size-3.5" />}
            label="Hide"
            tone="neutral"
            onClick={() => onPatch({ hidden: !entry.localState.hidden })}
          />
          <FlagButton
            active={entry.localState.archiveCandidate}
            icon={<Archive className="size-3.5" />}
            label="Archive"
            tone="blocked"
            onClick={() => onPatch({ archiveCandidate: !entry.localState.archiveCandidate })}
          />
        </div>
        <Separator />
        <div className="space-y-2">
          <div className="text-[11px] font-medium">Open</div>
          <div className="flex gap-2">
            {entry.url ? (
              <Button asChild size="sm" variant="outline" className="gap-1">
                <a href={entry.url} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-3.5 text-[var(--vault-active)]" />
                  Browser
                </a>
              </Button>
            ) : null}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="outline">
                  <MoreHorizontal className="size-3.5" />
                  Paths
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="max-w-[520px]">
                <DropdownMenuItem>{entry.dir}</DropdownMenuItem>
                {entry.readmePath ? <DropdownMenuItem>{entry.readmePath}</DropdownMenuItem> : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </div>
  )
}

function PrototypeNote({ entry }: { entry: PrototypeEntry }) {
  return (
    <article className="mx-auto max-w-3xl space-y-4">
      <div className="rounded-xl border border-border/70 bg-background/35 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2">
              <h1 className="truncate text-2xl font-semibold tracking-tight">{entry.title}</h1>
              <StatusBadge status={entry.status} />
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              {entry.question ?? 'No question field found in README.md.'}
            </p>
          </div>
          {entry.localState.favorite ? <Star className="size-5 shrink-0 text-[var(--vault-favorite)]" /> : null}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <InfoBlock icon={<Cpu className="size-3.5" />} label="Model" value={entry.model ?? 'unknown'} />
        <InfoBlock icon={<CalendarDays className="size-3.5" />} label="Date" value={entry.date ? formatDate(entry.date) : 'unknown'} />
        <InfoBlock icon={<Route className="size-3.5" />} label="Run" value={entry.run ?? 'not documented'} />
        <InfoBlock icon={<BadgeCheck className="size-3.5" />} label="Proof" value={entry.proof ?? 'missing'} />
        <InfoBlock icon={<FolderOpen className="size-3.5" />} label="Root" value={entry.root} />
        <InfoBlock icon={<Folder className="size-3.5" />} label="Folder" value={entry.dir} />
      </div>
      <div className="flex flex-wrap gap-1">
        {entry.tags.length ? (
          entry.tags.map((tag) => (
            <Badge key={tag} variant="outline" className="gap-1 border-border/70 text-[var(--vault-stale)]">
              <Tags className="size-3" />
              {tag}
            </Badge>
          ))
        ) : (
          <Badge variant="outline" className="text-muted-foreground">
            no tags
          </Badge>
        )}
      </div>
    </article>
  )
}

function ViewHeader({
  icon,
  title,
  detail,
  action,
}: {
  icon: ReactNode
  title: string
  detail: string
  action?: string
}) {
  return (
    <div className="flex h-11 items-center justify-between border-b border-border/70 bg-card/70 px-3">
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex size-7 items-center justify-center rounded-md border border-border/70 bg-background/60">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="truncate text-xs font-semibold">{title}</div>
          <div className="truncate text-[10px] uppercase text-muted-foreground">{detail}</div>
        </div>
      </div>
      {action ? (
        <Badge variant="outline" className="border-border/70 bg-background/70 text-[10px] text-muted-foreground">
          {action}
        </Badge>
      ) : null}
    </div>
  )
}

function PaneHeader({
  icon,
  title,
  count,
}: {
  icon: ReactNode
  title: string
  count?: number
}) {
  return (
    <div className="flex h-9 items-center justify-between border-b border-border/70 bg-card/70 px-2 text-xs">
      <span className="flex items-center gap-1.5 font-medium">
        {icon}
        {title}
      </span>
      {typeof count === 'number' ? <span className="tabular-nums text-muted-foreground">{count}</span> : null}
    </div>
  )
}

function RootStrip({ roots }: { roots: string[] }) {
  return (
    <div className="rounded-md border border-border/70 bg-background/40 p-2">
      <div className="mb-1 flex items-center gap-1.5 text-[10px] uppercase text-muted-foreground">
        <ShieldCheck className="size-3 text-[var(--vault-active)]" />
        Discovery root
      </div>
      <div className="truncate text-[11px]">{roots[0] ?? 'none configured'}</div>
    </div>
  )
}

function FilterGroup({
  title,
  items,
  getIcon,
}: {
  title: string
  items: [string, number][]
  getIcon: (label: string) => ReactNode
}) {
  return (
    <section>
      <div className="mb-1 px-1 text-[10px] uppercase text-muted-foreground">{title}</div>
      <div className="space-y-1">
        {items.map(([label, count]) => {
          const color = title === 'Status' ? statusTone(label as PrototypeStatus).color : undefined
          return (
            <div
              key={label}
              className="flex h-7 items-center justify-between rounded-md border border-border/55 bg-background/25 px-2 text-[11px]"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <span className={color ? undefined : 'text-muted-foreground'} style={color ? { color } : undefined}>
                  {getIcon(label)}
                </span>
                <span className="truncate">{label}</span>
              </span>
              <span className="tabular-nums text-muted-foreground">{count}</span>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function Metric({
  icon,
  label,
  value,
  tone,
}: {
  icon: ReactNode
  label: string
  value: number
  tone: string
}) {
  return (
    <div className="metric-card rounded-md border p-2">
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <span style={{ color: accentColor(tone) }}>{icon}</span>
        {label}
      </div>
      <div className="mt-1 text-sm font-semibold tabular-nums">{value}</div>
    </div>
  )
}

function InfoBlock({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-md border border-border/70 bg-background/35 p-3">
      <div className="flex items-center gap-1.5 text-[10px] uppercase text-muted-foreground">
        <span className="text-[var(--vault-active)]">{icon}</span>
        {label}
      </div>
      <div className="mt-1 break-all text-[12px]">{value}</div>
    </div>
  )
}

function EmptyState({ icon, title, detail }: { icon: ReactNode; title: string; detail: string }) {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="rounded-xl border border-dashed border-border/70 bg-background/35 p-6 text-center">
        <div className="mx-auto mb-3 flex size-10 items-center justify-center rounded-lg border border-border/70 bg-muted/40">
          {icon}
        </div>
        <div className="text-sm font-medium">{title}</div>
        <div className="mt-1 text-xs text-muted-foreground">{detail}</div>
      </div>
    </div>
  )
}

function FlagButton({
  active,
  icon,
  label,
  tone,
  onClick,
}: {
  active?: boolean
  icon: ReactNode
  label: string
  tone: string
  onClick: () => void
}) {
  return (
    <Button
      variant={active ? 'secondary' : 'outline'}
      size="sm"
      onClick={onClick}
      className="gap-1.5 border-[1.5px]"
      style={
        active
          ? ({
              color: accentColor(tone),
            })
          : undefined
      }
    >
      <span style={{ color: active ? accentColor(tone) : undefined }} className={active ? undefined : 'text-muted-foreground'}>
        {icon}
      </span>
      {label}
    </Button>
  )
}

function StatusBadge({
  status,
  compact,
}: {
  status: PrototypeEntry['status']
  compact?: boolean
}) {
  const tone = statusTone(status)
  return (
    <Badge
      variant="outline"
      className={`gap-1 border-border/70 bg-background/40 capitalize ${compact ? 'h-5 px-1.5 text-[10px]' : ''}`}
      style={{ color: tone.color }}
    >
      {tone.icon}
      {tone.label}
    </Badge>
  )
}

function statusTone(status: PrototypeStatus): StatusTone {
  switch (status) {
    case 'active':
      return {
        color: 'var(--vault-active)',
        label: 'active',
        icon: <CheckCircle2 className="size-3" />,
      }
    case 'answered':
      return {
        color: 'var(--vault-favorite)',
        label: 'answered',
        icon: <BadgeCheck className="size-3" />,
      }
    case 'blocked':
      return {
        color: 'var(--vault-blocked)',
        label: 'blocked',
        icon: <TriangleAlert className="size-3" />,
      }
    case 'stale':
      return {
        color: 'var(--vault-stale)',
        label: 'stale',
        icon: <Clock3 className="size-3" />,
      }
    default:
      return {
        color: 'var(--vault-unknown)',
        label: 'unknown',
        icon: <CircleDashed className="size-3" />,
      }
  }
}

function groupCount(
  entries: PrototypeEntry[],
  getKey: (entry: PrototypeEntry) => string,
): [string, number][] {
  const counts = new Map<string, number>()
  for (const entry of entries) {
    const key = getKey(entry)
    counts.set(key, (counts.get(key) ?? 0) + 1)
  }
  return Array.from(counts.entries()).sort((left, right) => right[1] - left[1])
}

function calendarDays(entries: PrototypeEntry[]) {
  const today = new Date()
  const year = today.getFullYear()
  const month = today.getMonth()
  const first = new Date(year, month, 1)
  const start = new Date(first)
  start.setDate(first.getDate() - first.getDay())

  return Array.from({ length: 35 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const key = formatDateKey(date)
    return {
      key,
      label: date.getDate().toString(),
      isCurrentMonth: date.getMonth() === month,
      entries: entries.filter((entry) => entry.date === key),
    }
  })
}

function viewFromHash(): PrototypeView {
  const hash = window.location.hash.replace('#', '')
  return viewItems.some((item) => item.value === hash) ? (hash as PrototypeView) : 'notes'
}

function formatDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDate(value: string): string {
  const date = new Date(`${value}T00:00:00`)
  if (Number.isNaN(date.getTime())) return value
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date)
}

function accentColor(tone: string): string {
  switch (tone) {
    case 'active':
      return 'var(--vault-active)'
    case 'review':
      return 'var(--vault-review)'
    case 'blocked':
      return 'var(--vault-blocked)'
    case 'stale':
      return 'var(--vault-stale)'
    case 'favorite':
      return 'var(--vault-favorite)'
    default:
      return 'var(--vault-unknown)'
  }
}

function reasonLabel(reason: string): string {
  if (reason.startsWith('tag:')) return reason.replace('tag:', 'tag ')
  return reason
}

export default App
