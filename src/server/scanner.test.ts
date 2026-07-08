import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { describe, expect, test } from 'bun:test'
import { scanPrototypes } from './scanner'

describe('scanPrototypes', () => {
  test('detects prototype folders from README and index.html', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'prototype-vault-'))
    const dir = path.join(root, 'workflow-tools', 'tiny-browser')
    await mkdir(dir, { recursive: true })
    await writeFile(
      path.join(dir, 'README.md'),
      [
        '# Tiny Browser',
        '',
        'question: Can this be detected automatically?',
        'status: active',
        'tags: workflow-tools, browser-ui',
        'model: GPT-5',
        'date: 2026-07-07',
      ].join('\n'),
      'utf8',
    )
    await writeFile(path.join(dir, 'index.html'), '<main>ok</main>', 'utf8')

    const entries = await scanPrototypes(
      { roots: [root], prototypeServerBaseUrl: 'http://127.0.0.1:4137/prototype' },
      {},
    )

    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({
      id: 'workflow-tools/tiny-browser',
      title: 'Tiny Browser',
      category: 'workflow-tools',
      status: 'active',
      url: 'http://127.0.0.1:4137/prototype/workflow-tools/tiny-browser/',
    })
    expect(entries[0].tags).toEqual(['workflow-tools', 'browser-ui'])
  })

  test('detects chronological standalone prototypes from metadata.json', async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), 'prototype-vault-'))
    const dir = path.join(root, '2026', '07', '001-calendar-browser')
    await mkdir(dir, { recursive: true })
    await writeFile(
      path.join(dir, 'metadata.json'),
      JSON.stringify({
        id: '2026/07/001-calendar-browser',
        month: '2026-07',
        number: 1,
        slug: 'calendar-browser',
        title: 'Calendar Browser',
        category: 'workflow-tools',
        status: 'active',
        date: '2026-07-08',
        model: 'GPT-5',
        tags: ['browser-ui', 'calendar'],
        question: 'Can the vault load chronological prototypes?',
        details: 'Standalone prototype archived for review.',
        views: ['overview', 'calendar'],
      }),
      'utf8',
    )
    await writeFile(path.join(dir, 'index.html'), '<main>ok</main>', 'utf8')

    const entries = await scanPrototypes(
      { roots: [root], prototypeServerBaseUrl: 'http://127.0.0.1:4137/prototype' },
      {},
    )

    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({
      id: '2026/07/001-calendar-browser',
      title: 'Calendar Browser',
      slug: 'calendar-browser',
      category: 'workflow-tools',
      status: 'active',
      relativePath: '2026/07/001-calendar-browser',
      url: 'http://127.0.0.1:4137/prototype/2026/07/001-calendar-browser/',
    })
    expect(entries[0].tags).toEqual(['browser-ui', 'calendar'])
    expect(entries[0].views).toEqual(['overview', 'calendar'])
  })
})
