import { describe, expect, it } from 'vitest'
import { newRow } from '../db/rows.ts'
import { CORE_EXERCISES, TEMPLATES, coreExerciseData, exerciseDefaults } from '../db/seed.ts'
import type { Exercise } from '../db/types.ts'
import { rankCoreCandidates, suggestCore, type CoreHistoryEntry, type CoreSuggestionInput } from './coreSuggestion.ts'

const now = new Date(2026, 11, 17, 18, 0)
const exercises: Exercise[] = [
  ...CORE_EXERCISES.map((e) => newRow(coreExerciseData(e))),
  newRow({ ...exerciseDefaults(), name: 'Supino', primaryMuscle: 'peito' }),
]
const byName = (name: string) => exercises.find((e) => e.name === name)!
const template = (name: string) => TEMPLATES.find((t) => t.name === name)!
const daysAgo = (n: number) => new Date(2026, 11, 17 - n, 18, 0).toISOString()
const done = (name: string, n: number, sessionId = `s${n}`): CoreHistoryEntry => ({
  exerciseId: byName(name).id,
  sessionId,
  date: daysAgo(n),
})

const input = (patch: Partial<CoreSuggestionInput> = {}): CoreSuggestionInput => ({
  exercises,
  template: template('Peito e tríceps'),
  location: 'gym',
  history: [],
  previousSessionId: null,
  now,
  rules: { targetCount: 3, maxSkill: 1 },
  ...patch,
})
const names = (i: CoreSuggestionInput) => suggestCore(i).map((c) => c.exercise.name)

describe('suggestCore', () => {
  it('só sugere exercícios de core', () => {
    expect(names(input())).not.toContain('Supino')
  })

  it('peito: L-sit no início e biset de oblíquos no fim, sem tríceps no finalizador', () => {
    const picks = suggestCore(input())
    expect(picks.map((p) => [p.block, p.exercise.name])).toEqual([
      ['skill', 'L-sit'],
      ['core_finisher', 'Mão no tornozelo (toes to toes)'],
      ['core_finisher', 'Rotação com peso (russian twist)'],
    ])
    expect(picks[0].reason).toBe('habilidade · nunca feito')
  })

  it('perna A: L na barra no início (isometria no foco), alavanca longa no fim', () => {
    const picks = suggestCore(input({ template: template('Perna A') }))
    expect(picks[0]).toMatchObject({ block: 'skill' })
    expect(picks[0].exercise.coreCategory).toBe('isometric')
    expect(picks.slice(1).every((p) => p.block === 'core_finisher' && p.inFocus)).toBe(true)
    expect(picks.slice(1).some((p) => p.exercise.coreCategory === 'long_lever')).toBe(true)
  })

  it('com 2 exercícios, não sobra vaga para habilidade (o finalizador é pelo menos um biset)', () => {
    const picks = suggestCore(input({ rules: { targetCount: 2, maxSkill: 1 } }))
    expect(picks.map((p) => p.block)).toEqual(['core_finisher', 'core_finisher'])
  })

  it('habilidade vem antes do finalizador', () => {
    const blocks = suggestCore(input({ template: template('Perna A') })).map((c) => c.block)
    expect(blocks).toEqual([...blocks].sort((a, b) => (a === 'skill' ? -1 : b === 'skill' ? 1 : 0)))
  })

  it('exclui o core da sessão anterior, de qualquer ficha', () => {
    const history = [done('Mão no tornozelo (toes to toes)', 2, 'anterior')]
    const result = rankCoreCandidates(input({ history, previousSessionId: 'anterior' }))
    expect(result.excluded.get(byName('Mão no tornozelo (toes to toes)').id)).toBe('previous_session')
    expect(names(input({ history, previousSessionId: 'anterior' }))).not.toContain('Mão no tornozelo (toes to toes)')
  })

  it('dragon flag: pelo menos 2 dias de intervalo e no máximo 2 vezes por semana', () => {
    const ombro = template('Ombro')
    const df = byName('Dragon flag').id
    const excludedWith = (history: CoreHistoryEntry[]) =>
      rankCoreCandidates(input({ template: ombro, history })).excluded.get(df)

    expect(excludedWith([done('Dragon flag', 1)])).toBe('min_days')
    expect(excludedWith([done('Dragon flag', 2)])).toBeUndefined()
    expect(excludedWith([done('Dragon flag', 5), done('Dragon flag', 3)])).toBe('max_per_week')
    expect(excludedWith([done('Dragon flag', 9), done('Dragon flag', 3)])).toBeUndefined()
  })

  it('costas: nada de pegada no finalizador, mas habilidade com pegada pode ir para o início', () => {
    const { ranked, excluded } = rankCoreCandidates(input({ template: template('Costas e bíceps') }))
    expect(excluded.get(byName('Leg raises no banco romano').id)).toBe('avoid_demand')
    expect(excluded.get(byName('Elevação de pernas na barra').id)).toBe('avoid_demand')
    expect(ranked.find((c) => c.exercise.name === 'L na barra')?.block).toBe('skill')
    for (const p of suggestCore(input({ template: template('Costas e bíceps') }))) {
      if (p.block === 'core_finisher') expect(p.exercise.demands).not.toContain('grip')
    }
  })

  it('respeita o local do treino', () => {
    const picks = names(input({ location: 'outdoor', template: null }))
    expect(picks).not.toContain('Abdominal na máquina deitado (Gym80 3034)')
    expect(picks).not.toContain('Leg raises no banco romano')
  })

  it('dentro do foco, prefere o que está há mais tempo sem fazer', () => {
    const history = [done('Mão no tornozelo (toes to toes)', 3), done('Rotação com peso (russian twist)', 10)]
    const picks = suggestCore(input({ history, rules: { targetCount: 1, maxSkill: 0 } }))
    expect(picks.map((p) => p.exercise.name)).toEqual(['Rotação com peso (russian twist)'])
    expect(picks[0].reason).toBe('foco da ficha · última vez há 10 dias')
  })

  it('quantidades vêm das regras em dados', () => {
    expect(suggestCore(input({ rules: { targetCount: 2, maxSkill: 0 } }))).toHaveLength(2)
    const noSkill = suggestCore(input({ template: template('Perna A'), rules: { targetCount: 3, maxSkill: 0 } }))
    expect(noSkill.every((p) => p.block === 'core_finisher')).toBe(true)
  })

  it('alterna categorias ao completar fora do foco', () => {
    const picks = suggestCore(input({ template: null, rules: { targetCount: 3, maxSkill: 0 } }))
    const categories = picks.map((p) => p.exercise.coreCategory)
    expect(new Set(categories).size).toBe(3)
  })

  it('arquivados ficam de fora', () => {
    const archived = exercises.map((e) => (e.name.startsWith('Rotação com peso') ? { ...e, archived: true } : e))
    expect(names(input({ exercises: archived }))).not.toContain('Rotação com peso (russian twist)')
  })
})
