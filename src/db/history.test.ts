import { beforeEach, describe, expect, it } from 'vitest'
import { db } from './db.ts'
import { exerciseRecordsBefore, loadHistory, previousTemplateVolume } from './history.ts'
import { newRow } from './rows.ts'
import { addExerciseToSession, deleteSet, finishSession, logSet, startSessionFromTemplate, updateSessionExercise } from './sessions.ts'
import { addExerciseToTemplate } from './templates.ts'

beforeEach(async () => {
  await db.delete()
  await db.open()
})

const values = (loadKg: number | null, reps: number) => ({ loadKg, reps, durationSec: null, loadEnteredAsPlates: false })
const byName = async (name: string) => (await db.exercises.filter((e) => e.name === name).first())!
const peito = async () => (await db.templates.filter((t) => t.name === 'Peito e tríceps').first())!

/** Uma sessão de Peito com supino nas cargas dadas, começando `daysAgo` dias atrás. */
async function peitoSession(daysAgo: number, loads: number[]) {
  const t = await peito()
  const id = await startSessionFromTemplate(t.id)
  const startedAt = new Date(Date.now() - daysAgo * 86_400_000).toISOString()
  await db.sessions.update(id, { startedAt })
  const supino = await byName('Supino reto com barra')
  const item = await addExerciseToSession(id, supino.id)
  for (const load of loads) await logSet(item, values(load, 10), false)
  await finishSession(id, null)
  return { id, item, startedAt }
}

describe('leitura para os indicadores', () => {
  it('monta as sessões só com linhas vivas, da mais antiga para a mais nova', async () => {
    const b = await peitoSession(1, [60, 60, 62.5])
    const a = await peitoSession(8, [60])
    const extra = await logSet(b.item, values(70, 1), false)
    await deleteSet(extra)

    const { bundles, exercises, templateItems, bodyweightAt } = await loadHistory()
    expect(bundles.map((x) => x.session.id)).toEqual([a.id, b.id])
    const supino = bundles[1].items.find((it) => it.exercise.name === 'Supino reto com barra')!
    expect(supino.sets.map((s) => s.loadKg)).toEqual([60, 60, 62.5])
    expect(bundles[1].items.some((it) => it.item.block === 'core_finisher')).toBe(true)
    expect(exercises.size).toBeGreaterThan(40)
    expect(templateItems.size).toBe(0)
    expect(bodyweightAt(b.startedAt)).toBeNull()
  })

  it('peso corporal vem das medições', async () => {
    await db.bodyMeasurements.add(newRow({ date: '2020-01-01', weightKg: 81, heightCm: null, extras: {} }))
    const { bodyweightAt } = await loadHistory()
    expect(bodyweightAt(new Date().toISOString())).toBe(81)
  })

  it('recordes anteriores e volume da última sessão da ficha', async () => {
    await peitoSession(8, [60, 65])
    await peitoSession(3, [60, 60])
    const skipped = await peitoSession(1, [100])
    const supino = await byName('Supino reto com barra')
    await updateSessionExercise(skipped.item, { skipped: true })

    const t = await peito()
    await addExerciseToTemplate(t.id, supino.id)
    const now = { id: 'atual', startedAt: new Date().toISOString(), templateId: t.id }
    const rec = await exerciseRecordsBefore(supino.id, now)
    expect(rec.sessions).toBe(2) // a pulada não conta
    expect(rec.maxLoad).toBe(65)
    // A sessão mais recente da ficha só tem o supino pulado (volume 0): vale a anterior.
    expect(await previousTemplateVolume(now)).toBe(600 + 600)
  })
})
