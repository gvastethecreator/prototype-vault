import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { PrototypeLocalState } from '../shared/prototype'

type StateFile = Record<string, PrototypeLocalState>

const stateDir = path.join(process.cwd(), '.prototype-vault')
const statePath = path.join(stateDir, 'state.json')

export async function readLocalState(): Promise<StateFile> {
  try {
    const raw = await readFile(statePath, 'utf8')
    return JSON.parse(raw) as StateFile
  } catch {
    return {}
  }
}

export async function patchLocalState(
  id: string,
  patch: PrototypeLocalState,
): Promise<PrototypeLocalState> {
  const state = await readLocalState()
  const next = { ...state[id], ...patch }

  for (const [key, value] of Object.entries(next)) {
    if (value === undefined) {
      delete next[key as keyof PrototypeLocalState]
    }
  }

  state[id] = next
  await mkdir(stateDir, { recursive: true })
  await writeFile(statePath, JSON.stringify(state, null, 2), 'utf8')
  return next
}
