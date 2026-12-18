import type { CoreCategory } from '../db/types.ts'
import { workSets } from './base.ts'
import type { SessionBundle } from './types.ts'

export const CORE_DISTRIBUTION_DAYS = 14

const CATEGORIES: CoreCategory[] = ['isometric', 'long_lever', 'obliques', 'classic']

/** Séries válidas de core por categoria nos últimos `days` dias, para ver se o rodízio está equilibrado. */
export function coreDistribution(
  bundles: SessionBundle[],
  now: Date,
  days = CORE_DISTRIBUTION_DAYS,
): { category: CoreCategory; sets: number }[] {
  const since = now.getTime() - days * 24 * 60 * 60 * 1000
  const count = new Map<CoreCategory, number>(CATEGORIES.map((c) => [c, 0]))
  for (const b of bundles) {
    if (new Date(b.session.startedAt).getTime() < since) continue
    for (const it of b.items) {
      const category = it.exercise.coreCategory
      if (category) count.set(category, count.get(category)! + workSets(it).length)
    }
  }
  return CATEGORIES.map((category) => ({ category, sets: count.get(category)! }))
}
