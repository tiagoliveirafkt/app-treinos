import { useLiveQuery } from 'dexie-react-hooks'
import { DEFAULT_CORE_RULES, type CoreRules } from '../domain/coreSuggestion.ts'
import { db } from './db.ts'
import { nowIso } from './rows.ts'

/** Preferências guardadas em dados (tabela `settings`), com valor padrão. */
export const SETTINGS = {
  coreRules: { key: 'coreRules', defaults: DEFAULT_CORE_RULES },
} as const

type SettingDef<T> = { key: string; defaults: T }

export async function getSetting<T extends object>(def: SettingDef<T>): Promise<T> {
  const row = await db.settings.get(def.key)
  return { ...def.defaults, ...((row?.value as Partial<T>) ?? {}) }
}

export async function setSetting<T extends object>(def: SettingDef<T>, patch: Partial<T>): Promise<void> {
  const current = await getSetting(def)
  await db.settings.put({ key: def.key, value: { ...current, ...patch }, updatedAt: nowIso() })
}

export function useSetting<T extends object>(def: SettingDef<T>): T | undefined {
  return useLiveQuery(() => getSetting(def), [def.key])
}

export const getCoreRules = (): Promise<CoreRules> => getSetting(SETTINGS.coreRules)
