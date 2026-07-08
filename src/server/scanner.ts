import { readdir, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import type {
  PrototypeEntry,
  PrototypeGraph,
  PrototypeGraphEdge,
  PrototypeGraphNode,
  PrototypeLocalState,
  PrototypeStatus,
  PrototypeSummary,
} from '../shared/prototype'
import type { PrototypeVaultConfig } from './config'

const ignoredNames = new Set([
  '.git',
  '.next',
  '.prototype-vault',
  'build',
  'coverage',
  'dist',
  'node_modules',
  'output',
])

const statusValues = new Set<PrototypeStatus>([
  'active',
  'answered',
  'blocked',
  'stale',
  'unknown',
])

interface Candidate {
  dir: string
  root: string
  files: Set<string>
  mtimeMs: number
}

interface ReadmeMeta {
  title?: string
  fields: Record<string, string>
}

export async function scanPrototypes(
  config: PrototypeVaultConfig,
  localState: Record<string, PrototypeLocalState>,
): Promise<PrototypeEntry[]> {
  const candidates = (
    await Promise.all(config.roots.map((root) => scanRoot(path.resolve(root))))
  ).flat()

  const entries = await Promise.all(
    candidates.map((candidate) => toPrototypeEntry(candidate, config, localState)),
  )

  return entries.sort((left, right) => {
    const byDate = (right.date ?? '').localeCompare(left.date ?? '')
    return byDate || left.title.localeCompare(right.title)
  })
}

export function summarizePrototypes(entries: PrototypeEntry[]): PrototypeSummary {
  const visible = entries.filter((entry) => !entry.localState.hidden)

  return {
    total: entries.length,
    visible: visible.length,
    active: visible.filter((entry) => entry.status === 'active').length,
    review: visible.filter(
      (entry) => entry.localState.review || entry.status === 'answered',
    ).length,
    blocked: visible.filter((entry) => entry.status === 'blocked').length,
    stale: visible.filter((entry) => entry.status === 'stale').length,
    roots: Array.from(new Set(entries.map((entry) => entry.root))),
  }
}

export function buildGraph(
  entries: PrototypeEntry[],
  selectedId: string,
): PrototypeGraph {
  const selected = entries.find((entry) => entry.id === selectedId) ?? entries[0]

  if (!selected) {
    return { selectedId, nodes: [], edges: [] }
  }

  const scored = entries
    .filter((entry) => entry.id !== selected.id)
    .map((entry) => ({ entry, reason: relationReason(selected, entry) }))
    .filter((item) => item.reason !== 'nearby')
    .slice(0, 8)

  const fallback = entries
    .filter(
      (entry) =>
        entry.id !== selected.id &&
        !scored.some((item) => item.entry.id === entry.id),
    )
    .slice(0, Math.max(0, 4 - scored.length))
    .map((entry) => ({ entry, reason: 'nearby' }))

  const related = scored.concat(fallback)
  const nodes: PrototypeGraphNode[] = [selected, ...related.map((item) => item.entry)].map(
    (entry) => ({
      id: entry.id,
      title: entry.title,
      category: entry.category,
      status: entry.status,
      reason: entry.id === selected.id ? 'selected' : relationReason(selected, entry),
    }),
  )
  const edges: PrototypeGraphEdge[] = related.map((item) => ({
    from: selected.id,
    to: item.entry.id,
    reason: item.reason,
  }))

  return { selectedId: selected.id, nodes, edges }
}

async function scanRoot(root: string): Promise<Candidate[]> {
  const results: Candidate[] = []

  await walk(root, root, results, 0)
  return results
}

async function walk(
  root: string,
  dir: string,
  results: Candidate[],
  depth: number,
): Promise<void> {
  if (depth > 8) return

  let children
  try {
    children = await readdir(dir, { withFileTypes: true })
  } catch {
    return
  }

  const files = new Set(
    children.filter((child) => child.isFile()).map((child) => String(child.name)),
  )

  if (isPrototypeFolder(files)) {
    const info = await stat(dir)
    results.push({ dir, root, files, mtimeMs: info.mtimeMs })
    return
  }

  await Promise.all(
    children
      .filter((child) => child.isDirectory())
      .filter((child) => !ignoredNames.has(String(child.name)))
      .filter((child) => !String(child.name).startsWith('.'))
      .map((child) =>
        walk(root, path.join(dir, String(child.name)), results, depth + 1),
      ),
  )
}

function isPrototypeFolder(files: Set<string>): boolean {
  if (files.has('prototype.json')) return true
  if (files.has('metadata.json') && files.has('index.html')) return true
  if (files.has('index.html') && files.has('README.md')) return true
  if (files.has('package.json') && files.has('README.md')) return true
  return false
}

async function toPrototypeEntry(
  candidate: Candidate,
  config: PrototypeVaultConfig,
  localState: Record<string, PrototypeLocalState>,
): Promise<PrototypeEntry> {
  const relativePath = normalizePath(path.relative(candidate.root, candidate.dir))
  const parts = relativePath.split('/').filter(Boolean)
  const folderSlug = parts.at(-1) ?? path.basename(candidate.dir)
  const derivedCategory = parts.length > 1 ? parts[0] : 'uncategorized'
  const readmePath = candidate.files.has('README.md')
    ? path.join(candidate.dir, 'README.md')
    : undefined
  const meta = readmePath ? await readReadmeMeta(readmePath) : { fields: {} }
  const prototypeJson = candidate.files.has('prototype.json')
    ? await readPrototypeJson(path.join(candidate.dir, 'prototype.json'))
    : {}
  const metadataJson = candidate.files.has('metadata.json')
    ? await readPrototypeJson(path.join(candidate.dir, 'metadata.json'))
    : {}
  const fields = { ...meta.fields, ...prototypeJson, ...metadataJson }
  const slug = clean(fields.slug) ?? stripNumberPrefix(folderSlug)
  const id = clean(fields.id) ?? (relativePath || slug)
  const category = clean(fields.category) ?? derivedCategory
  const date = clean(fields.date) ?? dateFromMtime(candidate.mtimeMs)
  const url =
    clean(fields.url) ??
    (candidate.files.has('index.html')
      ? buildPrototypeUrl(config, relativePath)
      : undefined)

  return {
    id,
    title: clean(fields.title) ?? meta.title ?? titleFromSlug(slug),
    slug,
    category,
    status: parseStatus(fields.status),
    tags: parseList(fields.tags),
    views: parseList(fields.views),
    model: clean(fields.model),
    date,
    question: clean(fields.question),
    proof: clean(fields.proof),
    run: clean(fields.run),
    url,
    root: candidate.root,
    dir: candidate.dir,
    relativePath,
    readmePath,
    indexPath: candidate.files.has('index.html')
      ? path.join(candidate.dir, 'index.html')
      : undefined,
    packagePath: candidate.files.has('package.json')
      ? path.join(candidate.dir, 'package.json')
      : undefined,
    mtimeMs: candidate.mtimeMs,
    localState: localState[id] ?? {},
  }
}

async function readReadmeMeta(readmePath: string): Promise<ReadmeMeta> {
  const raw = await readFile(readmePath, 'utf8')
  const lines = raw.split(/\r?\n/)
  const title = lines
    .find((line) => line.startsWith('# '))
    ?.replace(/^#\s+/, '')
    .trim()
  const fields: Record<string, string> = {}

  for (const line of lines.slice(0, 80)) {
    const match = /^([A-Za-z][\w-]*):\s*(.+?)\s*$/.exec(line)
    if (match) fields[match[1].toLowerCase()] = match[2]
  }

  return { title, fields }
}

async function readPrototypeJson(filePath: string): Promise<Record<string, string>> {
  try {
    const parsed = JSON.parse(await readFile(filePath, 'utf8')) as Record<string, unknown>
    return Object.fromEntries(
      Object.entries(parsed).map(([key, value]) => [key.toLowerCase(), String(value)]),
    )
  } catch {
    return {}
  }
}

function parseStatus(value: string | undefined): PrototypeStatus {
  const status = clean(value)?.toLowerCase() as PrototypeStatus | undefined
  return status && statusValues.has(status) ? status : 'unknown'
}

function parseList(value: string | undefined): string[] {
  return clean(value)
    ?.split(',')
    .map((item) => item.trim())
    .filter(Boolean) ?? []
}

function relationReason(left: PrototypeEntry, right: PrototypeEntry): string {
  const sharedTags = left.tags.filter((tag) => right.tags.includes(tag))
  if (left.category === right.category) return 'category'
  if (sharedTags.length) return `tag:${sharedTags[0]}`
  if (left.model && left.model === right.model) return 'model'
  if (left.status === right.status && left.status !== 'unknown') return 'status'
  return 'nearby'
}

function buildPrototypeUrl(
  config: PrototypeVaultConfig,
  relativePath: string,
): string | undefined {
  if (!config.prototypeServerBaseUrl) return undefined
  return `${config.prototypeServerBaseUrl.replace(/\/$/, '')}/${relativePath}/`
}

function normalizePath(value: string): string {
  return value.split(path.sep).join('/')
}

function titleFromSlug(slug: string): string {
  return slug
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join(' ')
}

function stripNumberPrefix(slug: string): string {
  return slug.replace(/^\d{3,4}-/, '')
}

function dateFromMtime(mtimeMs: number): string {
  return new Date(mtimeMs).toISOString().slice(0, 10)
}

function clean(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}
