import type { CoreCategory, Demand, Location, MeasureType, SessionBlock } from './types.ts'

/** Grupos musculares: a chave é guardada no banco, o rótulo aparece na tela. */
export const MUSCLES: Record<string, string> = {
  peito: 'Peito',
  costas: 'Costas',
  ombro: 'Ombro',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  antebraco: 'Antebraço',
  trapezio: 'Trapézio',
  core: 'Core (abdômen)',
  lombar: 'Lombar',
  quadriceps: 'Quadríceps',
  posterior: 'Posterior de coxa',
  gluteo: 'Glúteo',
  panturrilha: 'Panturrilha',
  adutores: 'Adutores',
}

export const EQUIPMENT: Record<string, string> = {
  barra: 'Barra',
  halter: 'Halter',
  maquina: 'Máquina',
  polia: 'Polia',
  kettlebell: 'Kettlebell',
  elastico: 'Elástico',
  barra_fixa: 'Barra fixa',
  paralelas: 'Paralelas',
  argolas: 'Argolas',
  banco: 'Banco',
  banco_romano: 'Banco romano',
  nenhum: 'Nenhum',
}

export const LOCATIONS: Record<Location, string> = {
  gym: 'Academia',
  home: 'Casa',
  outdoor: 'Rua',
}

export const MEASURE_TYPES: Record<MeasureType, string> = {
  load_reps: 'Carga e reps',
  reps: 'Reps',
  time: 'Tempo',
}

export const CORE_CATEGORIES: Record<CoreCategory, string> = {
  isometric: 'Isometria e anti-extensão',
  long_lever: 'Alavanca longa e excêntricos',
  obliques: 'Oblíquos e rotação',
  classic: 'Clássicos e sobrecarga',
}

export const DEMANDS: Record<Demand, string> = {
  grip: 'Pegada',
  triceps: 'Tríceps',
  shoulders: 'Ombros',
  hip_flexors: 'Flexores do quadril',
}

export const BLOCKS: Record<SessionBlock, string> = {
  skill: 'Início · habilidade',
  main: 'Treino',
  core_finisher: 'Core final',
}

/** Chave do grupo muscular de core (antes da versão 2 do banco era 'abdomen'). */
export const CORE_MUSCLE = 'core'

export const muscleLabel = (key: string) => MUSCLES[key] ?? key
export const equipmentLabel = (key: string | null) => (key ? (EQUIPMENT[key] ?? key) : null)

/** Cor de cada grupo no calendário (dia colorido pelo grupo principal da sessão). */
export const MUSCLE_COLORS: Record<string, string> = {
  peito: '#f43f5e',
  triceps: '#ec4899',
  costas: '#3b82f6',
  biceps: '#06b6d4',
  ombro: '#f59e0b',
  trapezio: '#eab308',
  antebraco: '#0ea5e9',
  quadriceps: '#8b5cf6',
  posterior: '#a855f7',
  gluteo: '#d946ef',
  panturrilha: '#6366f1',
  adutores: '#7c3aed',
  lombar: '#14b8a6',
  core: '#10b981',
}
export const DEFAULT_MUSCLE_COLOR = '#a1a1aa'
