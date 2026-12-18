import { describe, expect, it } from 'vitest'
import { bench, bodyweight, crunch, plank, pulldown, pullup, session } from './fixtures.ts'
import { intensity, sessionContext, sessionStats, sessionsOverview } from './session.ts'

const PEITO = 'tpl-peito'
const template = [
  { exerciseId: bench.id, order: 0 },
  { exerciseId: pulldown.id, order: 1 },
  { exerciseId: pullup.id, order: 2 },
]

const older = session('2026-02-23T18:00:00Z', [{ exercise: bench, sets: [[60, 10], [60, 10]] }], { templateId: PEITO })
const previous = session(
  '2026-03-02T18:00:00Z',
  [
    { exercise: bench, sets: [[60, 10], [60, 10], [60, 8]] },
    { exercise: pulldown, sets: [[50, 12]] },
  ],
  { templateId: PEITO },
)
const other = session('2026-03-05T18:00:00Z', [{ exercise: bench, sets: [[100, 1]] }], { templateId: 'tpl-outra' })
const today = session(
  '2026-03-09T18:00:00Z',
  [
    { exercise: bench, sets: [[20, 15, 'w'], [62.5, 10], [62.5, 9], [62.5, 8]], effort: 'hard', note: 'ombro ok' },
    { exercise: crunch, sets: [[null, 20], [null, 15]], block: 'core_finisher', increaseNext: true },
    { exercise: pullup, sets: [[null, 8]], skipped: true },
    { exercise: plank, sets: [{ durationSec: 60, restSec: 90 }], block: 'core_finisher' },
  ],
  { templateId: PEITO },
)
const all = [older, previous, other, today]
const stats = sessionStats(today, sessionContext(today, all, bodyweight(80), template))

describe('estatísticas da sessão', () => {
  it('volume, séries, aquecimento e reps (sem pulados nem aquecimento)', () => {
    expect(stats.volume).toBe(62.5 * 27)
    expect(stats.workSets).toBe(6)
    expect(stats.warmupSets).toBe(1)
    expect(stats.totalReps).toBe(27 + 35)
  })

  it('duração até a última série válida e densidade', () => {
    // 8 séries a cada 2 min, a última válida é a 8ª (16 min); a pulada não tem série.
    expect(stats.durationMs).toBe(16 * 60_000)
    expect(stats.density).toBeCloseTo((62.5 * 27) / 16)
  })

  it('volume por grupo principal', () => {
    expect(stats.volumeByMuscle).toEqual([{ muscle: 'peito', volume: 62.5 * 27 }])
  })

  it('compara com a última sessão da mesma ficha (outra ficha no meio não conta)', () => {
    const supino = stats.exercises.find((x) => x.exerciseId === bench.id)!
    expect(supino.volumeChange).toBeCloseTo((62.5 * 27) / (60 * 28) - 1)
    expect(supino.setsChange).toBe(0)
    expect(supino.repsChange).toBeCloseTo(27 / 28 - 1)
    expect(stats.exercises.find((x) => x.exerciseId === crunch.id)!.volumeChange).toBeNull()
    expect(stats.vsPrevious!.sets).toBeCloseTo(6 / 4 - 1)
  })

  it('intensidade pela média das sessões anteriores da ficha', () => {
    const avg = (60 * 20 + (60 * 28 + 50 * 12)) / 2
    expect(stats.intensity!.ratio).toBeCloseTo((62.5 * 27) / avg)
    expect(stats.intensity!.level).toBe('normal') // 0,97
    expect(intensity(95, [100])!.level).toBe('normal')
    expect(intensity(110, [100])!.level).toBe('normal')
    expect(intensity(111, [100])!.level).toBe('intense')
    expect(intensity(100, [])).toBeNull()
  })

  it('recordes batidos contra todas as sessões anteriores, de qualquer ficha', () => {
    // Os 100 kg × 1 de outra ficha seguram os recordes de carga e de 1RM; o volume do dia é o maior.
    expect(stats.records).toEqual([{ exerciseId: bench.id, name: 'Supino', kinds: ['volume'] }])
  })

  it('fadiga: queda de reps com a mesma carga', () => {
    expect(stats.fatigue.byExercise.find((f) => f.exerciseId === bench.id)!.drop).toBeCloseTo(8 / 10 - 1)
    expect(stats.fatigue.byExercise.find((f) => f.exerciseId === crunch.id)!.drop).toBeCloseTo(15 / 20 - 1)
    expect(stats.fatigue.average).toBeCloseTo((-0.2 + -0.25) / 2)
  })

  it('ritmo entre séries e descanso cronometrado', () => {
    // Séries válidas aos 4, 6, 8 (supino), 10, 12 (abdominal) e 16 min (prancha; a pulada tem série aos 14).
    expect(stats.pace.avgIntervalSec).toBeCloseTo(((16 - 4) * 60) / 5)
    expect(stats.pace.avgRestSec).toBe(90)
  })

  it('desvios da ficha: pulado, trocado, adicionado', () => {
    expect(stats.deviations).toEqual({ skipped: [pullup.id], swapped: [], added: [], removed: [pulldown.id] })
  })

  it('marcadores, notas, peso corporal e carga relativa', () => {
    expect(stats.markers.hard).toEqual([bench.id])
    expect(stats.markers.increaseNext).toEqual([crunch.id])
    expect(stats.markers.notes).toEqual([{ exerciseId: bench.id, name: 'Supino', note: 'ombro ok' }])
    expect(stats.relativeLoad).toBeCloseTo((62.5 * 27) / 80)
  })

  it('troca: exercício da ficha que saiu e um novo no lugar', () => {
    const swapped = session('2026-03-12T18:00:00Z', [
      { exercise: crunch, sets: [[null, 10]] }, // no bloco do treino, fora da ficha
      { exercise: pulldown, sets: [[50, 12]] },
      { exercise: pullup, sets: [[null, 8]] },
    ], { templateId: PEITO })
    const s = sessionStats(swapped, sessionContext(swapped, all, bodyweight(80), template))
    expect(s.deviations).toEqual({ skipped: [], swapped: [{ from: bench.id, to: crunch.id }], added: [], removed: [] })
  })

  it('treino livre: sem comparação, intensidade nem desvios', () => {
    const free = session('2026-03-10T18:00:00Z', [{ exercise: pullup, sets: [[null, 10]] }])
    const s = sessionStats(free, sessionContext(free, all, bodyweight(80), null))
    expect(s.vsPrevious).toBeNull()
    expect(s.intensity).toBeNull()
    expect(s.deviations).toBeNull()
    expect(s.volume).toBe(800)
  })
})

describe('resumo para listas', () => {
  it('volume, duração e intensidade de cada sessão numa passada', () => {
    const overview = sessionsOverview(all, bodyweight(80))
    expect(overview.get(older.session.id)).toMatchObject({ volume: 1200, intensity: null, workSets: 2 })
    expect(overview.get(previous.session.id)!.intensity!.ratio).toBeCloseTo(2280 / 1200)
    expect(overview.get(today.session.id)).toMatchObject({ volume: stats.volume, durationMs: stats.durationMs, hard: true })
    expect(overview.get(today.session.id)!.intensity!.ratio).toBeCloseTo(stats.intensity!.ratio)
    expect(overview.get(other.session.id)!.intensity).toBeNull() // primeira da ficha
  })
})
