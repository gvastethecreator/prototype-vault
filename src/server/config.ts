import { access, readFile } from 'node:fs/promises'
import path from 'node:path'

export interface PrototypeVaultConfig {
  roots: string[]
  prototypeServerBaseUrl?: string
}

const defaultConfig: PrototypeVaultConfig = {
  roots: ['D:/DEV/agents-matrix/prototypes/categories'],
  prototypeServerBaseUrl: 'http://127.0.0.1:51237/p',
}

export async function loadConfig(cwd = process.cwd()): Promise<PrototypeVaultConfig> {
  const configPath = path.join(cwd, 'prototype-vault.config.json')

  try {
    await access(configPath)
    const raw = await readFile(configPath, 'utf8')
    const parsed = JSON.parse(raw) as Partial<PrototypeVaultConfig>

    return {
      roots: parsed.roots?.length ? parsed.roots : defaultConfig.roots,
      prototypeServerBaseUrl:
        parsed.prototypeServerBaseUrl ?? defaultConfig.prototypeServerBaseUrl,
    }
  } catch {
    return defaultConfig
  }
}
