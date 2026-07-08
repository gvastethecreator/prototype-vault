import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  Archive,
  BadgeCheck,
  Box,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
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
  ListChecks,
  Loader2,
  MoreHorizontal,
  Network,
  Eye,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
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

interface PrototypeTreeMonth {
  key: string
  label: string
  entries: PrototypeEntry[]
}

interface PrototypeTreeYear {
  key: string
  label: string
  months: PrototypeTreeMonth[]
}

const viewItems: Array<{ value: PrototypeView; label: string; icon: ReactNode }> = [
  { value: 'preview', label: 'Preview', icon: <Eye className="size-3.5" /> },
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
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [view, setViewState] = useState<PrototypeView>(() => viewFromHash())
  const [loadState, setLoadState] = useState<LoadState>('idle')
  const [graph, setGraph] = useState<PrototypeGraph | null>(null)
  const [leftPanelOpen, setLeftPanelOpen] = useState(true)
  const [rightPanelOpen, setRightPanelOpen] = useState(true)
  const [previewMaximized, setPreviewMaximized] = useState(false)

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

  useEffect(() => {
    if (view !== 'preview') setPreviewMaximized(false)
  }, [view])

  const searchableEntries = useMemo(() => {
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

  const visibleEntries = useMemo(
    () =>
      searchableEntries.filter((entry) => {
        if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false
        if (statusFilter !== 'all' && entry.status !== statusFilter) return false
        return true
      }),
    [categoryFilter, searchableEntries, statusFilter],
  )

  useEffect(() => {
    if (!entries.length) return
    if (visibleEntries.length && !visibleEntries.some((entry) => entry.id === selectedId)) {
      setSelectedId(visibleEntries[0].id)
    }
  }, [entries.length, selectedId, visibleEntries])

  const selected = entries.find((entry) => entry.id === selectedId) ?? visibleEntries[0]
  const categories = groupCount(searchableEntries, (entry) => entry.category)
  const statuses = groupCount(searchableEntries, (entry) => entry.status)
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

  if (previewMaximized) {
    return (
      <MaximizedPrototype
        entry={selected}
        onExit={() => setPreviewMaximized(false)}
      />
    )
  }

  return (
    <div className="vault-shell grid h-dvh grid-rows-[50px_minmax(0,1fr)_24px] bg-background text-foreground">
      <header className="vault-topbar flex items-center gap-2 border-b px-2">
        <div className="vault-brand flex w-60 items-center gap-2 px-1">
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

        <div className="vault-search relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search prototypes"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search prototypes, tags, model..."
            className="h-9 rounded-md border-[1.5px] bg-background/70 pl-7 text-xs"
          />
        </div>

        <Tabs className="vault-view-tabs" value={view} onValueChange={(value) => setView(value as PrototypeView)}>
          <TabsList className="vault-tabs-list !h-10">
            {viewItems.map((item) => (
              <TabsTrigger key={item.value} value={item.value} className="vault-tab-trigger !h-9 px-3 text-xs">
                {item.icon}
                <span className="tab-label">{item.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <Button
          variant="outline"
          size="sm"
          onClick={loadPrototypes}
          disabled={loadState === 'loading'}
          className="vault-scan-button h-9"
        >
          {loadState === 'loading' ? (
            <Loader2 className="size-3.5 animate-spin text-[var(--vault-review)]" />
          ) : (
            <RefreshCw className="size-3.5 text-[var(--vault-active)]" />
          )}
          Scan
        </Button>
      </header>

      <main
        className={`vault-main-grid relative grid min-h-0 gap-2 p-2 ${
          leftPanelOpen ? 'is-left-visible' : 'is-left-hidden'
        } ${rightPanelOpen ? 'is-right-visible' : 'is-right-hidden'}`}
      >
        {!leftPanelOpen ? (
          <button
            type="button"
            className="panel-restore panel-restore-left"
            aria-label="Show navigator panel"
            onClick={() => setLeftPanelOpen(true)}
          >
            <PanelLeftOpen className="size-3.5" />
            Navigator
          </button>
        ) : null}
        {!rightPanelOpen ? (
          <button
            type="button"
            className="panel-restore panel-restore-right"
            aria-label="Show inspector panel"
            onClick={() => setRightPanelOpen(true)}
          >
            Inspector
            <PanelRightOpen className="size-3.5" />
          </button>
        ) : null}
        {leftPanelOpen ? (
        <aside className="vault-panel vault-navigator-panel min-h-0 overflow-hidden rounded-lg border">
          <PaneHeader
            icon={<FolderOpen className="size-3.5 text-[var(--vault-active)]" />}
            title="Navigator"
            count={visibleEntries.length}
            action={
              <Button
                size="icon"
                variant="ghost"
                className="h-9 w-9"
                aria-label="Hide navigator panel"
                onClick={() => setLeftPanelOpen(false)}
              >
                <PanelLeftClose className="size-3.5 text-muted-foreground" />
              </Button>
            }
          />
          <div className="flex h-[calc(100%-36px)] min-h-0 flex-col">
            <div className="navigator-controls border-b border-border/70 p-2">
              <RootStrip roots={roots} />
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                <FilterSelect
                  title="Status"
                  items={statuses}
                  selected={statusFilter}
                  onSelect={setStatusFilter}
                />
                <FilterSelect
                  title="Category"
                  items={categories}
                  selected={categoryFilter}
                  onSelect={setCategoryFilter}
                />
              </div>
              <NavigatorStats summary={summary} visibleCount={visibleEntries.length} />
            </div>
            <PrototypeNavigator
              entries={visibleEntries}
              selectedId={selected?.id}
              onSelect={setSelectedId}
              onResetFilters={() => {
                setCategoryFilter('all')
                setStatusFilter('all')
                setQuery('')
              }}
            />
            </div>
        </aside>
        ) : null}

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
              selected={selected}
              selectedId={selected?.id}
              view={view}
              onSelect={setSelectedId}
              onMaximizePreview={() => setPreviewMaximized(true)}
            />
          )}
        </section>

        {rightPanelOpen ? (
        <aside className="vault-panel vault-inspector min-h-0 overflow-hidden rounded-lg border">
          {selected ? (
            <Inspector
              entry={selected}
              onClose={() => setRightPanelOpen(false)}
              onPatch={(patch) => patchState(selected.id, patch)}
            />
          ) : (
            <EmptyState
              icon={<CircleDashed className="size-6 text-muted-foreground" />}
              title="No prototype selected"
              detail="Scan a root or change filters."
            />
          )}
        </aside>
        ) : null}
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
  selected,
  selectedId,
  view,
  onSelect,
  onMaximizePreview,
}: {
  entries: PrototypeEntry[]
  graph: PrototypeGraph | null
  selected?: PrototypeEntry
  selectedId?: string
  view: PrototypeView
  onSelect: (id: string) => void
  onMaximizePreview: () => void
}) {
  if (!entries.length) {
    return (
      <EmptyState
        icon={<FolderOpen className="size-6 text-[var(--vault-review)]" />}
        title="No prototypes found"
        detail="Adjust search or filters, then scan again."
      />
    )
  }

  if (view === 'preview') return <PreviewView entry={selected} onMaximize={onMaximizePreview} />
  if (view === 'calendar') return <CalendarView entries={entries} onSelect={onSelect} />
  if (view === 'review') return <ReviewView entries={entries} onSelect={onSelect} />
  if (view === 'graph') return <GraphView graph={graph} selectedId={selectedId} onSelect={onSelect} />

  return <NotesView entry={selected} />
}

function PrototypeNavigator({
  entries,
  selectedId,
  onSelect,
  onResetFilters,
}: {
  entries: PrototypeEntry[]
  selectedId?: string
  onSelect: (id: string) => void
  onResetFilters: () => void
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-9 items-center justify-between border-b border-border/70 px-2">
        <div className="min-w-0 text-xs font-semibold">Prototype tree</div>
        <Button size="sm" variant="ghost" className="quiet-ghost h-8 px-2 text-xs" onClick={onResetFilters}>
          Reset
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-1.5">
        {entries.length ? (
          <PrototypeTree entries={entries} selectedId={selectedId} onSelect={onSelect} />
        ) : (
          <EmptyState
            icon={<Search className="size-6 text-muted-foreground" />}
            title="No matches"
            detail="Reset filters or scan again."
          />
        )}
      </div>
    </div>
  )
}

function PrototypeTree({
  entries,
  selectedId,
  onSelect,
}: {
  entries: PrototypeEntry[]
  selectedId?: string
  onSelect: (id: string) => void
}) {
  const tree = useMemo(() => buildPrototypeTree(entries), [entries])
  const selectedEntry = entries.find((entry) => entry.id === selectedId)
  const [expanded, setExpanded] = useState<Set<string>>(() => initialExpandedTree(entries))

  useEffect(() => {
    setExpanded((current) => {
      const next = new Set(current)
      for (const key of selectedEntry ? treeKeysForEntry(selectedEntry) : []) next.add(key)
      return next
    })
  }, [selectedEntry])

  function toggle(key: string) {
    setExpanded((current) => {
      const next = new Set(current)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  return (
    <div className="prototype-tree space-y-1">
      {tree.map((year) => {
        const yearOpen = expanded.has(year.key)
        return (
          <div key={year.key} className="tree-branch">
            <TreeNodeButton
              depth={0}
              icon={<FolderOpen className="size-3.5 text-[var(--vault-active)]" />}
              label={year.label}
              count={year.months.reduce((sum, month) => sum + month.entries.length, 0)}
              open={yearOpen}
              onClick={() => toggle(year.key)}
            />
            {yearOpen ? (
              <div className="space-y-1">
                {year.months.map((month) => {
                  const monthOpen = expanded.has(month.key)
                  return (
                    <div key={month.key}>
                      <TreeNodeButton
                        depth={1}
                        icon={<CalendarDays className="size-3.5 text-[var(--vault-stale)]" />}
                        label={month.label}
                        count={month.entries.length}
                        open={monthOpen}
                        onClick={() => toggle(month.key)}
                      />
                      {monthOpen ? (
                        <div className="space-y-1">
                          {month.entries.map((entry) => (
                            <PrototypeTreeLeaf
                              key={entry.id}
                              entry={entry}
                              selected={selectedId === entry.id}
                              onSelect={onSelect}
                            />
                          ))}
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

function TreeNodeButton({
  depth,
  icon,
  label,
  count,
  open,
  onClick,
}: {
  depth: number
  icon: ReactNode
  label: string
  count: number
  open: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className="tree-node flex h-10 w-full items-center gap-1.5 rounded-md border px-2 text-left text-xs"
      style={{ paddingLeft: `${8 + depth * 14}px` }}
      onClick={onClick}
    >
      {open ? <ChevronDown className="size-3.5 text-muted-foreground" /> : <ChevronRight className="size-3.5 text-muted-foreground" />}
      <span className="shrink-0">{icon}</span>
      <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
      <span className="tabular-nums text-muted-foreground">{count}</span>
    </button>
  )
}

function PrototypeTreeLeaf({
  entry,
  selected,
  onSelect,
}: {
  entry: PrototypeEntry
  selected: boolean
  onSelect: (id: string) => void
}) {
  const tone = statusTone(entry.status)
  const slug = entry.relativePath.split(/[\\/]/).at(-1) ?? entry.title

  return (
    <button
      type="button"
      onClick={() => onSelect(entry.id)}
      className={`tree-leaf group flex min-h-10 w-full items-start gap-2 rounded-md border py-1.5 pr-2 text-left ${
        selected ? 'is-active' : ''
      }`}
    >
      <span className="mt-0.5 shrink-0 pl-8" style={{ color: tone.color }}>
        {tone.icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-xs font-medium leading-4">{entry.title}</span>
        </span>
        <span className="mt-0.5 block truncate text-[10px] leading-3 text-muted-foreground">{slug}</span>
      </span>
    </button>
  )
}

function PreviewView({ entry, onMaximize }: { entry?: PrototypeEntry; onMaximize: () => void }) {
  const [frameVersion, setFrameVersion] = useState(0)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setLoading(Boolean(entry?.url))
  }, [entry?.id, entry?.url])

  if (!entry) {
    return (
      <EmptyState
        icon={<Eye className="size-6 text-muted-foreground" />}
        title="Select a prototype"
        detail="The live prototype preview lands here."
      />
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="preview-chrome">
        <div className="preview-title min-w-0">
          <span className="preview-icon">
            <Eye className="size-3.5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-semibold">{entry.title}</span>
            <span className="block truncate text-[10px] text-muted-foreground">{entry.relativePath}</span>
          </span>
        </div>
        <div className="preview-context min-w-0">
          <StatusBadge status={entry.status} compact />
          <span className="truncate text-xs text-muted-foreground">
            {entry.question ?? 'No question field found.'}
          </span>
        </div>
        <div className="preview-actions">
          <Button
            size="icon"
            variant="outline"
            className="chrome-icon-button"
            aria-label="Reload prototype preview"
            title="Reload preview"
            disabled={!entry.url}
            onClick={() => {
              setLoading(Boolean(entry.url))
              setFrameVersion((current) => current + 1)
            }}
          >
            <RefreshCw className="size-3.5 text-[var(--vault-active)]" />
          </Button>
          {entry.url ? (
            <Button asChild size="icon" variant="outline" className="chrome-icon-button">
              <a href={entry.url} target="_blank" rel="noreferrer" aria-label="Open prototype in browser" title="Open in browser">
                <ExternalLink className="size-3.5 text-[var(--vault-active)]" />
              </a>
            </Button>
          ) : null}
          <Button
            size="icon"
            variant="outline"
            className="chrome-icon-button"
            aria-label="Focus prototype preview"
            title="Focus preview"
            disabled={!entry.url}
            onClick={onMaximize}
          >
            <Maximize2 className="size-3.5 text-[var(--vault-active)]" />
          </Button>
        </div>
      </div>
      <div className="preview-surface relative min-h-0 flex-1 bg-black">
        {entry.url ? (
          <>
            {loading ? (
              <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-black/45">
                <div className="flex items-center gap-2 rounded-md border border-border/70 bg-background/90 px-3 py-2 text-[11px] text-muted-foreground">
                  <Loader2 className="size-3.5 animate-spin text-[var(--vault-active)]" />
                  Loading prototype
                </div>
              </div>
            ) : null}
            <iframe
              key={`${entry.id}-${frameVersion}`}
              title={`Preview: ${entry.title}`}
              src={entry.url}
              className="prototype-frame h-full w-full border-0"
              onLoad={() => setLoading(false)}
            />
          </>
        ) : (
          <EmptyState
            icon={<TriangleAlert className="size-6 text-[var(--vault-review)]" />}
            title="Preview unavailable"
            detail="This prototype has no served URL."
          />
        )}
      </div>
    </div>
  )
}

function MaximizedPrototype({
  entry,
  onExit,
}: {
  entry?: PrototypeEntry
  onExit: () => void
}) {
  const [frameVersion, setFrameVersion] = useState(0)
  const [loading, setLoading] = useState(Boolean(entry?.url))

  useEffect(() => {
    setLoading(Boolean(entry?.url))
  }, [entry?.id, entry?.url, frameVersion])

  return (
    <div className="prototype-focus-shell h-dvh bg-black text-foreground">
      {entry?.url ? (
        <>
          {loading ? (
            <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center bg-black/40">
              <div className="flex items-center gap-2 rounded-md border border-border/70 bg-background/90 px-3 py-2 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin text-[var(--vault-active)]" />
                Loading prototype
              </div>
            </div>
          ) : null}
          <iframe
            key={`${entry.id}-${frameVersion}`}
            title={`Focused preview: ${entry.title}`}
            src={entry.url}
            className="prototype-frame h-full w-full border-0"
            onLoad={() => setLoading(false)}
          />
        </>
      ) : (
        <EmptyState
          icon={<TriangleAlert className="size-6 text-[var(--vault-review)]" />}
          title="Preview unavailable"
          detail="This prototype has no served URL."
        />
      )}
      <div className="prototype-focus-controls">
        <Button
          size="sm"
          variant="outline"
          className="h-10 gap-1.5 border-[1.5px] bg-background/90"
          onClick={onExit}
        >
          <Minimize2 className="size-3.5 text-[var(--vault-active)]" />
          Restore
        </Button>
        {entry?.url ? (
          <>
            <Button
              size="sm"
              variant="outline"
              className="h-10 gap-1.5 border-[1.5px] bg-background/90"
              onClick={() => setFrameVersion((current) => current + 1)}
            >
              <RefreshCw className="size-3.5 text-[var(--vault-active)]" />
              Reload
            </Button>
            <Button asChild size="sm" variant="outline" className="h-10 gap-1.5 border-[1.5px] bg-background/90">
              <a href={entry.url} target="_blank" rel="noreferrer">
                <ExternalLink className="size-3.5 text-[var(--vault-active)]" />
                Open
              </a>
            </Button>
          </>
        ) : null}
      </div>
    </div>
  )
}

function NotesView({ entry }: { entry?: PrototypeEntry }) {
  return (
    <div className="h-full overflow-auto p-4">
      {entry ? (
        <PrototypeNote entry={entry} />
      ) : (
        <EmptyState
          icon={<FileText className="size-6 text-muted-foreground" />}
          title="Select a prototype"
          detail="The README-style preview lands here."
        />
      )}
    </div>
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
  onClose,
  onPatch,
}: {
  entry: PrototypeEntry
  onClose: () => void
  onPatch: (patch: PrototypeLocalState) => void
}) {
  const tone = statusTone(entry.status)

  return (
    <div className="flex h-full flex-col">
      <PaneHeader
        icon={<Tags className="size-3.5 text-[var(--vault-stale)]" />}
        title="Inspector"
        action={
          <Button
            size="icon"
            variant="ghost"
            className="h-9 w-9"
            aria-label="Hide inspector panel"
            onClick={onClose}
          >
            <PanelRightClose className="size-3.5 text-muted-foreground" />
          </Button>
        }
      />
      <div className="min-h-0 flex-1 space-y-4 overflow-auto p-3">
        <div className="inspector-summary">
          <div className="flex items-start gap-2">
            <div className="inspector-status-icon" style={{ color: tone.color }}>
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
              <Button asChild size="sm" variant="outline" className="quiet-action h-10 gap-1">
                <a href={entry.url} target="_blank" rel="noreferrer">
                  <ExternalLink className="size-3.5 text-[var(--vault-active)]" />
                  Browser
                </a>
              </Button>
            ) : null}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="outline" className="quiet-action h-10">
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
    <div className="view-header flex h-11 items-center justify-between border-b px-3">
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
  action,
}: {
  icon: ReactNode
  title: string
  count?: number
  action?: ReactNode
}) {
  return (
    <div className="pane-header flex h-9 items-center justify-between border-b px-2 text-xs">
      <span className="flex items-center gap-1.5 font-medium">
        {icon}
        {title}
      </span>
      <span className="flex items-center gap-1">
        {typeof count === 'number' ? <span className="tabular-nums text-muted-foreground">{count}</span> : null}
        {action}
      </span>
    </div>
  )
}

function RootStrip({ roots }: { roots: string[] }) {
  return (
    <div className="root-strip flex h-8 min-w-0 items-center gap-1.5 rounded-md border px-2">
      <ShieldCheck className="size-3 shrink-0 text-[var(--vault-active)]" />
      <span className="shrink-0 text-[10px] uppercase text-muted-foreground">Root</span>
      <span className="min-w-0 truncate text-[11px]">{roots[0] ?? 'none configured'}</span>
    </div>
  )
}

function FilterSelect({
  title,
  items,
  selected,
  onSelect,
}: {
  title: string
  items: [string, number][]
  selected: string
  onSelect: (value: string) => void
}) {
  const total = items.reduce((sum, item) => sum + item[1], 0)
  const selectedCount = selected === 'all' ? total : items.find(([label]) => label === selected)?.[1] ?? 0
  const selectedLabel = selected === 'all' ? 'All' : selected
  const triggerLabel = title === 'Category' ? 'Cat' : title

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="filter-dropdown-trigger" aria-label={title}>
          <span className="min-w-0 truncate">
            <span className="text-muted-foreground">{triggerLabel}: </span>
            {selectedLabel}
          </span>
          <span className="flex shrink-0 items-center gap-1 text-muted-foreground">
            <span className="tabular-nums">{selectedCount}</span>
            <ChevronDown className="size-3.5" />
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="filter-dropdown-content">
        <DropdownMenuItem className="filter-dropdown-item" onSelect={() => onSelect('all')}>
          <span className="min-w-0 flex-1 truncate">All</span>
          <span className="tabular-nums text-muted-foreground">{total}</span>
        </DropdownMenuItem>
        {items.map(([label, count]) => (
          <DropdownMenuItem
            key={label}
            className="filter-dropdown-item"
            onSelect={() => onSelect(label)}
          >
            <span className="min-w-0 flex-1 truncate">{label}</span>
            <span className="tabular-nums text-muted-foreground">{count}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function NavigatorStats({
  summary,
  visibleCount,
}: {
  summary: PrototypeSummary | null
  visibleCount: number
}) {
  return (
    <div className="navigator-stats mt-1.5 flex h-7 items-center gap-2 rounded-md px-2 text-[10px] text-muted-foreground">
      <span className="tabular-nums">
        <span className="text-foreground">{summary?.total ?? 0}</span> total
      </span>
      <span className="h-3 w-px bg-border/70" />
      <span className="tabular-nums">
        <span className="text-foreground">{visibleCount}</span> visible
      </span>
      <span className="h-3 w-px bg-border/70" />
      <span className="tabular-nums">
        <span className="text-[var(--vault-review)]">{summary?.review ?? 0}</span> review
      </span>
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
      className="quiet-action h-10 gap-1.5"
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
      className={`status-badge gap-1 capitalize ${compact ? 'h-5 px-1.5 text-[10px]' : ''}`}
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

function buildPrototypeTree(entries: PrototypeEntry[]): PrototypeTreeYear[] {
  const years = new Map<string, Map<string, PrototypeEntry[]>>()

  for (const entry of entries) {
    const { year, month } = treeDateParts(entry)
    const months = years.get(year) ?? new Map<string, PrototypeEntry[]>()
    const monthEntries = months.get(month) ?? []
    monthEntries.push(entry)
    months.set(month, monthEntries)
    years.set(year, months)
  }

  return Array.from(years.entries())
    .sort(([left], [right]) => right.localeCompare(left))
    .map(([year, months]) => ({
      key: `year:${year}`,
      label: year === 'unknown' ? 'Unknown year' : year,
      months: Array.from(months.entries())
        .sort(([left], [right]) => right.localeCompare(left))
        .map(([month, monthEntries]) => ({
          key: `year:${year}/month:${month}`,
          label: monthTreeLabel(year, month),
          entries: monthEntries.sort((left, right) => left.relativePath.localeCompare(right.relativePath)),
        })),
    }))
}

function initialExpandedTree(entries: PrototypeEntry[]): Set<string> {
  return new Set(entries[0] ? treeKeysForEntry(entries[0]) : [])
}

function treeKeysForEntry(entry: PrototypeEntry): string[] {
  const { year, month } = treeDateParts(entry)
  return [`year:${year}`, `year:${year}/month:${month}`]
}

function treeDateParts(entry: PrototypeEntry): { year: string; month: string } {
  const parts = entry.relativePath.split(/[\\/]/)
  const dateYear = entry.date?.slice(0, 4)
  const dateMonth = entry.date?.slice(5, 7)
  const year = /^\d{4}$/.test(parts[0] ?? '') ? parts[0] : dateYear ?? 'unknown'
  const month = /^\d{2}$/.test(parts[1] ?? '') ? parts[1] : dateMonth ?? 'unknown'
  return { year, month }
}

function monthTreeLabel(year: string, month: string): string {
  if (year === 'unknown' || month === 'unknown') return 'Unknown month'
  const date = new Date(`${year}-${month}-01T00:00:00`)
  if (Number.isNaN(date.getTime())) return `${year}/${month}`
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    year: 'numeric',
  }).format(date)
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
  return viewItems.some((item) => item.value === hash) ? (hash as PrototypeView) : 'preview'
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
