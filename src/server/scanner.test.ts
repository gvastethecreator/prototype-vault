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
      { roots: [root], prototypeServerBaseUrl: 'http://127.0.0.1:51237/p' },
      {},
    )

    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({
      id: 'workflow-tools/tiny-browser',
      title: 'Tiny Browser',
      category: 'workflow-tools',
      status: 'active',
      url: 'http://127.0.0.1:51237/p/workflow-tools/tiny-browser/',
    })
    expect(entries[0].tags).toEqual(['workflow-tools', 'browser-ui'])
  })
})
