import path from 'node:path'
import { loadConfig } from './config'
import { patchLocalState, readLocalState } from './local-state'
import { buildGraph, scanPrototypes, summarizePrototypes } from './scanner'
import type { PrototypeEntry, PrototypeLocalState } from '../shared/prototype'

const port = Number(process.env.PROTOTYPE_VAULT_API_PORT ?? 4137)

const server = Bun.serve({
  port,
  async fetch(request) {
    const url = new URL(request.url)

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders })
    }

    if (url.pathname.startsWith('/prototype/')) {
      return servePrototypeAsset(url.pathname)
    }

    if (!url.pathname.startsWith('/api')) {
      return serveStatic(url.pathname)
    }

    if (request.method === 'GET' && url.pathname === '/api/health') {
      return json({
        ok: true,
        service: 'prototype-vault',
        roots: (await loadConfig()).roots,
      })
    }

    if (
      (request.method === 'GET' || request.method === 'POST') &&
      (url.pathname === '/api/prototypes' || url.pathname === '/api/scan')
    ) {
      const entries = await loadEntries()
      return json({ entries, summary: summarizePrototypes(entries) })
    }

    if (request.method === 'GET' && url.pathname === '/api/graph') {
      const entries = await loadEntries()
      const selectedId = url.searchParams.get('prototypeId') ?? entries[0]?.id ?? ''
      return json(buildGraph(entries, selectedId))
    }

    if (url.pathname.startsWith('/api/prototypes/')) {
      const remainder = url.pathname.slice('/api/prototypes/'.length)

      if (request.method === 'GET') {
        const id = decodeURIComponent(remainder)
        const entries = await loadEntries()
        const entry = entries.find((prototype) => prototype.id === id)
        return entry ? json(entry) : json({ error: 'not_found' }, 404)
      }

      if (request.method === 'PATCH' && remainder.endsWith('/local-state')) {
        const id = decodeURIComponent(remainder.replace(/\/local-state$/, ''))
        const patch = (await request.json()) as PrototypeLocalState
        const localState = await patchLocalState(id, patch)
        return json({ id, localState })
      }
    }

    return json({ error: 'not_found' }, 404)
  },
})

console.log(`prototype-vault api listening on http://127.0.0.1:${server.port}`)

async function loadEntries(): Promise<PrototypeEntry[]> {
  const [config, localState] = await Promise.all([loadConfig(), readLocalState()])
  return scanPrototypes(config, localState)
}

function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: corsHeaders,
  })
}

const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS',
  'access-control-allow-headers': 'content-type',
}

async function serveStatic(pathname: string): Promise<Response> {
  const dist = path.join(process.cwd(), 'dist')
  const requestPath = pathname === '/' ? 'index.html' : pathname.slice(1)
  const filePath = path.normalize(path.join(dist, requestPath))

  if (!filePath.startsWith(dist)) {
    return json({ error: 'forbidden' }, 403)
  }

  const file = Bun.file(filePath)
  if (await file.exists()) {
    return new Response(file)
  }

  const index = Bun.file(path.join(dist, 'index.html'))
  if (await index.exists()) {
    return new Response(index)
  }

  return json({ error: 'dist_not_found', hint: 'Run bun run build first.' }, 404)
}

async function servePrototypeAsset(pathname: string): Promise<Response> {
  const config = await loadConfig()
  const requestedPath = decodeURIComponent(pathname.slice('/prototype/'.length))
    .replace(/^\/+/, '')
    .replace(/\\/g, '/')
  const segments = requestedPath.split('/').filter(Boolean)

  for (const root of config.roots) {
    const rootDir = path.resolve(root)
    for (let prefixLength = segments.length; prefixLength >= 1; prefixLength -= 1) {
      const prototypeDir = path.resolve(
        rootDir,
        ...segments.slice(0, prefixLength),
      )
      if (!isInside(rootDir, prototypeDir)) continue

      const index = Bun.file(path.join(prototypeDir, 'index.html'))
      if (!(await index.exists())) continue

      const assetPath = segments.slice(prefixLength).join('/') || 'index.html'
      const filePath = path.resolve(prototypeDir, assetPath)
      if (!isInside(prototypeDir, filePath)) {
        return json({ error: 'forbidden' }, 403)
      }

      const file = Bun.file(filePath)
      if (await file.exists()) {
        return new Response(file)
      }

      return json({ error: 'asset_not_found' }, 404)
    }
  }

  return json({ error: 'prototype_not_found' }, 404)
}

function isInside(parent: string, child: string): boolean {
  const normalizedParent = path.normalize(parent)
  const normalizedChild = path.normalize(child)
  return (
    normalizedChild === normalizedParent ||
    normalizedChild.startsWith(`${normalizedParent}${path.sep}`)
  )
}
