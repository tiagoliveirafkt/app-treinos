import { describe, expect, it } from 'vitest'
import { bench, crunch, pulldown, session } from './fixtures.ts'
import { calendarWeeks, monthlyFrequency, sessionMuscle, trainingDays, weekStreaks, weeklyFrequency } from './calendar.ts'

const local = (y: number, m: number, d: number, h = 18) => new Date(y, m - 1, d, h).toISOString()
const today = new Date(2026, 11, 18, 12) // sexta, 18/12/2026

describe('cor do dia', () => {
  it('grupo com mais séries, sem contar o core', () => {
    const b = session(local(2026, 12, 14), [
      { exercise: crunch, sets: [[null, 20], [null, 20], [null, 20]] },
      { exercise: bench, sets: [[60, 10], [60, 10]] },
      { exercise: pulldown, sets: [[50, 10]] },
    ])
    expect(sessionMuscle(b)).toBe('peito')
    expect(sessionMuscle(session(local(2026, 12, 14), [{ exercise: crunch, sets: [[null, 20]] }]))).toBe('core')
    expect(sessionMuscle(session(local(2026, 12, 14), []))).toBeNull()
  })

  it('agrupa sessões por dia local', () => {
    const days = trainingDays([
      session(local(2026, 12, 14, 7), [{ exercise: pulldown, sets: [[50, 10]] }], { id: 'a' }),
      session(local(2026, 12, 14, 19), [{ exercise: bench, sets: [[60, 10]] }], { id: 'b' }),
    ])
    expect(days.get('2026-12-14')).toEqual({ sessionIds: ['a', 'b'], muscle: 'costas' })
  })
})

describe('calendário', () => {
  it('colunas de segunda a domingo, a última é a semana atual', () => {
    const grid = calendarWeeks(new Map([['2026-12-16', { sessionIds: ['x'], muscle: 'peito' }]]), today, 3)
    expect(grid).toHaveLength(3)
    expect(grid[0][0].key).toBe('2026-11-30')
    expect(grid[2][2]).toMatchObject({ key: '2026-12-16', future: false, day: { muscle: 'peito' } })
    expect(grid[2][5]).toMatchObject({ key: '2026-12-19', future: true, day: null })
  })
})

describe('sequência', () => {
  it('semanas seguidas com treino; a semana atual sem treino ainda não quebra', () => {
    const dates = [local(2026, 12, 1), local(2026, 12, 9), local(2026, 12, 10)]
    expect(weekStreaks(dates, today)).toEqual({ daysThisWeek: 0, current: 2, record: 2 })
  })

  it('conta dias distintos da semana atual e guarda o recorde', () => {
    const dates = [
      // recorde antigo: 3 semanas seguidas
      local(2026, 10, 5), local(2026, 10, 12), local(2026, 10, 19),
      // pausa, depois 2 semanas até hoje
      local(2026, 12, 9), local(2026, 12, 14, 7), local(2026, 12, 14, 19), local(2026, 12, 16),
    ]
    expect(weekStreaks(dates, today)).toEqual({ daysThisWeek: 2, current: 2, record: 3 })
  })

  it('duas semanas sem treino zeram a atual, mas não o recorde', () => {
    expect(weekStreaks([local(2026, 11, 23), local(2026, 11, 30)], today)).toEqual({ daysThisWeek: 0, current: 0, record: 2 })
    expect(weekStreaks([], today)).toEqual({ daysThisWeek: 0, current: 0, record: 0 })
  })
})

describe('frequência', () => {
  it('sessões por semana com média móvel de 4 semanas', () => {
    const dates = [local(2026, 11, 23), local(2026, 11, 25), local(2026, 12, 2), local(2026, 12, 16), local(2026, 12, 17)]
    const weeks = weeklyFrequency(dates, today, 2)
    expect(weeks).toEqual([
      { weekStart: '2026-12-07', count: 0, average: (2 + 1 + 0 + 0) / 4 },
      { weekStart: '2026-12-14', count: 2, average: (2 + 1 + 0 + 2) / 4 },
    ])
  })

  it('sessões por mês', () => {
    expect(monthlyFrequency([local(2026, 11, 2), local(2026, 12, 1), local(2026, 12, 3)], today, 3)).toEqual([
      { month: '2026-10', count: 0 },
      { month: '2026-11', count: 1 },
      { month: '2026-12', count: 2 },
    ])
  })
})
