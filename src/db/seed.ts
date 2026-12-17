import { newRow } from './rows.ts'
import type { Exercise, ExerciseData, Location, WorkoutTemplate } from './types.ts'

type SeedExercise = Pick<ExerciseData, 'name' | 'primaryMuscle' | 'equipment'> &
  Partial<ExerciseData>

const GYM: Location[] = ['gym']
const ANYWHERE: Location[] = ['gym', 'home', 'outdoor']

/** Biblioteca inicial: exercícios comuns da rotação; o usuário edita ou arquiva. */
const EXERCISES: SeedExercise[] = [
  // Peito
  { name: 'Supino reto com barra', primaryMuscle: 'peito', secondaryMuscles: ['triceps', 'ombro'], equipment: 'barra', barWeightKg: 20 },
  { name: 'Supino inclinado com halteres', primaryMuscle: 'peito', secondaryMuscles: ['ombro', 'triceps'], equipment: 'halter' },
  { name: 'Crucifixo na máquina', primaryMuscle: 'peito', equipment: 'maquina' },
  { name: 'Crossover', primaryMuscle: 'peito', equipment: 'polia' },
  { name: 'Flexão de braço', primaryMuscle: 'peito', secondaryMuscles: ['triceps', 'ombro'], equipment: 'nenhum', measureType: 'reps', usesBodyweight: true, locations: ANYWHERE },
  { name: 'Mergulho nas paralelas', primaryMuscle: 'peito', secondaryMuscles: ['triceps', 'ombro'], equipment: 'paralelas', measureType: 'reps', usesBodyweight: true, locations: ['gym', 'outdoor'] },
  // Tríceps
  { name: 'Tríceps na polia', primaryMuscle: 'triceps', equipment: 'polia' },
  { name: 'Tríceps testa', primaryMuscle: 'triceps', equipment: 'barra' },
  { name: 'Tríceps francês com halter', primaryMuscle: 'triceps', equipment: 'halter' },
  // Ombro
  { name: 'Desenvolvimento com halteres', primaryMuscle: 'ombro', secondaryMuscles: ['triceps'], equipment: 'halter' },
  { name: 'Desenvolvimento militar com barra', primaryMuscle: 'ombro', secondaryMuscles: ['triceps'], equipment: 'barra', barWeightKg: 20 },
  { name: 'Elevação lateral', primaryMuscle: 'ombro', equipment: 'halter' },
  { name: 'Crucifixo inverso na máquina', primaryMuscle: 'ombro', secondaryMuscles: ['costas'], equipment: 'maquina' },
  { name: 'Encolhimento com halteres', primaryMuscle: 'trapezio', equipment: 'halter' },
  // Costas
  { name: 'Barra fixa', primaryMuscle: 'costas', secondaryMuscles: ['biceps'], equipment: 'barra_fixa', measureType: 'reps', usesBodyweight: true, locations: ['gym', 'outdoor'] },
  { name: 'Puxada frontal', primaryMuscle: 'costas', secondaryMuscles: ['biceps'], equipment: 'polia' },
  { name: 'Remada curvada com barra', primaryMuscle: 'costas', secondaryMuscles: ['biceps', 'lombar'], equipment: 'barra' },
  { name: 'Remada baixa', primaryMuscle: 'costas', secondaryMuscles: ['biceps'], equipment: 'polia' },
  { name: 'Remada unilateral com halter', primaryMuscle: 'costas', secondaryMuscles: ['biceps'], equipment: 'halter' },
  // Bíceps
  { name: 'Rosca direta com barra', primaryMuscle: 'biceps', secondaryMuscles: ['antebraco'], equipment: 'barra' },
  { name: 'Rosca alternada', primaryMuscle: 'biceps', equipment: 'halter' },
  { name: 'Rosca martelo', primaryMuscle: 'biceps', secondaryMuscles: ['antebraco'], equipment: 'halter' },
  { name: 'Rosca Scott na máquina', primaryMuscle: 'biceps', equipment: 'maquina' },
  // Perna
  { name: 'Agachamento livre', primaryMuscle: 'quadriceps', secondaryMuscles: ['gluteo', 'posterior'], equipment: 'barra', barWeightKg: 20 },
  { name: 'Leg press', primaryMuscle: 'quadriceps', secondaryMuscles: ['gluteo'], equipment: 'maquina' },
  { name: 'Cadeira extensora', primaryMuscle: 'quadriceps', equipment: 'maquina' },
  { name: 'Mesa flexora', primaryMuscle: 'posterior', equipment: 'maquina' },
  { name: 'Stiff', primaryMuscle: 'posterior', secondaryMuscles: ['gluteo', 'lombar'], equipment: 'barra' },
  { name: 'Afundo com halteres', primaryMuscle: 'quadriceps', secondaryMuscles: ['gluteo'], equipment: 'halter' },
  { name: 'Elevação pélvica', primaryMuscle: 'gluteo', secondaryMuscles: ['posterior'], equipment: 'barra' },
  { name: 'Cadeira adutora', primaryMuscle: 'adutores', equipment: 'maquina' },
  { name: 'Panturrilha em pé', primaryMuscle: 'panturrilha', equipment: 'maquina' },
  // Abdômen e calistenia
  { name: 'Prancha', primaryMuscle: 'abdomen', equipment: 'nenhum', measureType: 'time', usesBodyweight: true, locations: ANYWHERE },
  { name: 'L-sit', primaryMuscle: 'abdomen', secondaryMuscles: ['triceps'], equipment: 'paralelas', measureType: 'time', usesBodyweight: true, locations: ANYWHERE },
  { name: 'Dragon flag', primaryMuscle: 'abdomen', equipment: 'banco', measureType: 'reps', usesBodyweight: true, locations: ['gym', 'home'] },
  { name: 'Elevação de pernas na barra', primaryMuscle: 'abdomen', equipment: 'barra_fixa', measureType: 'reps', usesBodyweight: true, locations: ['gym', 'outdoor'] },
  { name: 'Front lever tuck', primaryMuscle: 'costas', secondaryMuscles: ['abdomen'], equipment: 'barra_fixa', measureType: 'time', usesBodyweight: true, locations: ['gym', 'outdoor'] },
]

const TEMPLATES: Pick<WorkoutTemplate, 'name' | 'rotationOrder' | 'rotationGroup'>[] = [
  { name: 'Peito e tríceps', rotationOrder: 1, rotationGroup: null },
  { name: 'Ombro', rotationOrder: 2, rotationGroup: null },
  { name: 'Costas e bíceps', rotationOrder: 3, rotationGroup: null },
  { name: 'Perna A', rotationOrder: 4, rotationGroup: 'perna' },
  { name: 'Perna B', rotationOrder: 4, rotationGroup: 'perna' },
]

export function exerciseDefaults(): ExerciseData {
  return {
    name: '',
    primaryMuscle: 'peito',
    secondaryMuscles: [],
    equipment: null,
    locations: GYM,
    measureType: 'load_reps',
    defaultReps: 12,
    usesBodyweight: false,
    barWeightKg: null,
    techniqueNote: null,
    machineSetting: null,
    restTargetSec: null,
    archived: false,
  }
}

/** Dados criados uma única vez, quando o banco local nasce. */
export function buildSeed(now: string): { exercises: Exercise[]; templates: WorkoutTemplate[] } {
  return {
    exercises: EXERCISES.map((e) => newRow({ ...exerciseDefaults(), ...e }, now)),
    templates: TEMPLATES.map((t) => newRow(t, now)),
  }
}
