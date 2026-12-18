import { describe, expect, it } from 'vitest'
import { bench, plank, pullup, session } from './fixtures.ts'
import { addSession, emptyRecords, newSetRecordKinds, sessionRecordKinds, setRecordKinds } from './records.ts'
import { workSets } from './base.ts'

const setsOf = (b: ReturnType<typeof session>) => workSets(b.items[0])

describe('recordes por série', () => {
  const history = addSession(
    emptyRecords(),
    setsOf(session('2026-03-01T10:00:00Z', [{ exercise: bench, sets: [[60, 12], [70, 8], [70, 6]] }])),
    bench,
    80,
  )
  const one = (load: number, reps: number) => setsOf(session('2026-03-08T10:00:00Z', [{ exercise: bench, sets: [[load, reps]] }]))[0]

  it('sem histórico nada é recorde', () => {
    expect(setRecordKinds(one(200, 12), bench, 80, emptyRecords())).toEqual([])
  })

  it('maior carga, mais reps na mesma carga e maior 1RM', () => {
    expect(setRecordKinds(one(72.5, 5), bench, 80, history)).toEqual(['load'])
    expect(setRecordKinds(one(70, 9), bench, 80, history)).toEqual(['reps', 'oneRm'])
    expect(setRecordKinds(one(60, 12), bench, 80, history)).toEqual([])
    expect(setRecordKinds(one(65, 12), bench, 80, history)).toEqual(['oneRm']) // carga nova, mais leve: não é recorde de reps
  })

  it('maior tempo em série por tempo', () => {
    const rec = addSession(emptyRecords(), setsOf(session('2026-03-01T10:00:00Z', [{ exercise: plank, sets: [{ durationSec: 60 }] }])), plank, 80)
    const longer = setsOf(session('2026-03-02T10:00:00Z', [{ exercise: plank, sets: [{ durationSec: 75 }] }]))[0]
    expect(setRecordKinds(longer, plank, 80, rec)).toEqual(['duration'])
  })

  it('barra fixa: mais reps sem carga', () => {
    const rec = addSession(emptyRecords(), setsOf(session('2026-03-01T10:00:00Z', [{ exercise: pullup, sets: [[null, 8]] }])), pullup, 80)
    const more = setsOf(session('2026-03-02T10:00:00Z', [{ exercise: pullup, sets: [[null, 10]] }]))[0]
    expect(setRecordKinds(more, pullup, 80, rec)).toEqual(['reps', 'oneRm'])
  })
})

describe('recordes da sessão', () => {
  const prior = addSession(
    emptyRecords(),
    setsOf(session('2026-03-01T10:00:00Z', [{ exercise: bench, sets: [[60, 10], [60, 10]] }])),
    bench,
    80,
  )

  it('uma marca repetida no mesmo dia conta uma vez; volume maior também é recorde', () => {
    const today = setsOf(session('2026-03-08T10:00:00Z', [{ exercise: bench, sets: [[60, 11], [60, 11], [60, 11]] }]))
    expect(sessionRecordKinds(today, bench, 80, prior)).toEqual(['reps', 'oneRm', 'volume'])
  })

  it('sem histórico, nada', () => {
    const today = setsOf(session('2026-03-08T10:00:00Z', [{ exercise: bench, sets: [[100, 10]] }]))
    expect(sessionRecordKinds(today, bench, 80, emptyRecords())).toEqual([])
  })
})

describe('aviso de recorde ao salvar', () => {
  const prior = addSession(emptyRecords(), setsOf(session('2026-03-01T10:00:00Z', [{ exercise: bench, sets: [[60, 10]] }])), bench, 80)
  const s = (loadKg: number, reps: number, isWarmup = false) => ({ loadKg, reps, durationSec: null, isWarmup })

  it('conta as séries de hoje: a mesma marca não avisa duas vezes', () => {
    expect(newSetRecordKinds(s(62.5, 10), [], bench, 80, prior)).toEqual(['load', 'oneRm'])
    expect(newSetRecordKinds(s(62.5, 10), [s(62.5, 10)], bench, 80, prior)).toEqual([])
    expect(newSetRecordKinds(s(62.5, 11), [s(62.5, 10)], bench, 80, prior)).toEqual(['reps', 'oneRm'])
  })

  it('aquecimento e primeira vez não avisam', () => {
    expect(newSetRecordKinds(s(100, 10, true), [], bench, 80, prior)).toEqual([])
    expect(newSetRecordKinds(s(100, 10), [s(90, 10)], bench, 80, emptyRecords())).toEqual([])
  })
})
