import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { useGoBack } from '../app/useGoBack.ts'
import { BackHeader, Button, Chip, EmptyState, Field, Segmented, Select, TextArea, TextInput, Toggle } from '../components/ui.tsx'
import { EQUIPMENT, LOCATIONS, MEASURE_TYPES, MUSCLES } from '../db/catalog.ts'
import { createExercise, setExerciseArchived, updateExercise, useExercise } from '../db/exercises.ts'
import { exerciseDefaults } from '../db/seed.ts'
import type { Exercise, ExerciseData, Location, MeasureType } from '../db/types.ts'
import { formatDecimal, parseDecimal } from '../domain/numbers.ts'

const BACK = '/biblioteca'
const REST_PRESETS = [60, 90, 120, 180]

export function ExerciseFormScreen() {
  const { id } = useParams()
  const isNew = id === undefined
  const exercise = useExercise(id)

  if (isNew) return <ExerciseForm key="novo" />
  if (exercise === undefined) return null // carregando
  if (exercise === null || exercise.deletedAt) {
    return (
      <>
        <BackHeader to={BACK} title="Exercício" />
        <EmptyState>Exercício não encontrado.</EmptyState>
      </>
    )
  }
  return <ExerciseForm key={exercise.id} exercise={exercise} />
}

/** Campos numéricos ficam como texto enquanto o usuário digita ("2," é válido no meio). */
interface Draft extends Omit<ExerciseData, 'defaultReps' | 'barWeightKg' | 'restTargetSec'> {
  defaultReps: string
  barWeightKg: string
  restTargetSec: string
}

function toDraft(data: ExerciseData): Draft {
  return {
    ...data,
    defaultReps: String(data.defaultReps),
    barWeightKg: formatDecimal(data.barWeightKg),
    restTargetSec: data.restTargetSec === null ? '' : String(data.restTargetSec),
  }
}

function fromDraft(d: Draft): ExerciseData {
  const reps = parseDecimal(d.defaultReps)
  const rest = parseDecimal(d.restTargetSec)
  const bar = parseDecimal(d.barWeightKg)
  return {
    ...d,
    name: d.name.trim(),
    defaultReps: reps && reps > 0 ? Math.round(reps) : 12,
    barWeightKg: d.measureType === 'load_reps' && bar && bar > 0 ? bar : null,
    restTargetSec: rest && rest > 0 ? Math.round(rest) : null,
    techniqueNote: d.techniqueNote?.trim() || null,
    machineSetting: d.machineSetting?.trim() || null,
  }
}

function ExerciseForm({ exercise }: { exercise?: Exercise }) {
  const goBack = useGoBack(BACK)
  const [draft, setDraft] = useState<Draft>(() => toDraft(exercise ?? exerciseDefaults()))
  const [saving, setSaving] = useState(false)
  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))

  const toggleIn = <T,>(list: T[], item: T) =>
    list.includes(item) ? list.filter((x) => x !== item) : [...list, item]

  const canSave = draft.name.trim() !== '' && draft.locations.length > 0 && !saving

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!canSave) return
    setSaving(true)
    const data = fromDraft(draft)
    if (exercise) await updateExercise(exercise.id, data)
    else await createExercise(data)
    goBack()
  }

  async function toggleArchived() {
    if (!exercise) return
    await setExerciseArchived(exercise.id, !exercise.archived)
    goBack()
  }

  return (
    <form onSubmit={save}>
      <BackHeader to={BACK} title={exercise ? 'Editar exercício' : 'Novo exercício'} />
      <div className="space-y-5">
        <Field label="Nome">
          <TextInput
            value={draft.name}
            onChange={(e) => set({ name: e.target.value })}
            placeholder="Ex.: Supino reto com barra"
            autoFocus={!exercise}
            required
          />
        </Field>

        <Field label="Tipo de medida">
          <Segmented<MeasureType>
            value={draft.measureType}
            onChange={(measureType) => set({ measureType })}
            options={MEASURE_TYPES}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Grupo principal">
            <Select
              value={draft.primaryMuscle}
              onChange={(m) =>
                m && set({ primaryMuscle: m, secondaryMuscles: draft.secondaryMuscles.filter((s) => s !== m) })
              }
              options={MUSCLES}
            />
          </Field>
          <Field label="Equipamento">
            <Select
              value={draft.equipment}
              onChange={(equipment) => set({ equipment })}
              options={EQUIPMENT}
              placeholder="Não informado"
            />
          </Field>
        </div>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-zinc-300">Grupos secundários</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(MUSCLES)
              .filter(([key]) => key !== draft.primaryMuscle)
              .map(([key, label]) => (
                <Chip
                  key={key}
                  selected={draft.secondaryMuscles.includes(key)}
                  onClick={() => set({ secondaryMuscles: toggleIn(draft.secondaryMuscles, key) })}
                >
                  {label}
                </Chip>
              ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium text-zinc-300">Onde dá para fazer</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.entries(LOCATIONS) as [Location, string][]).map(([key, label]) => (
              <Chip
                key={key}
                selected={draft.locations.includes(key)}
                onClick={() => set({ locations: toggleIn(draft.locations, key) })}
              >
                {label}
              </Chip>
            ))}
          </div>
          {draft.locations.length === 0 && (
            <p className="mt-1 text-xs text-amber-400">Escolha pelo menos um local.</p>
          )}
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          {draft.measureType !== 'time' && (
            <Field label="Reps padrão">
              <TextInput
                inputMode="numeric"
                value={draft.defaultReps}
                onChange={(e) => set({ defaultReps: e.target.value })}
              />
            </Field>
          )}
          {draft.measureType === 'load_reps' && (
            <Field label="Peso da barra (kg)" hint="Somado quando você digita só as anilhas.">
              <TextInput
                inputMode="decimal"
                placeholder="Sem barra"
                value={draft.barWeightKg}
                onChange={(e) => set({ barWeightKg: e.target.value })}
              />
            </Field>
          )}
        </div>

        <Toggle
          checked={draft.usesBodyweight}
          onChange={(usesBodyweight) => set({ usesBodyweight })}
          label="Usa o peso corporal"
          description="A carga digitada vira carga extra; os cálculos somam seu peso."
        />

        <Field label="Descanso alvo (segundos)">
          <TextInput
            inputMode="numeric"
            placeholder="Sem alvo"
            value={draft.restTargetSec}
            onChange={(e) => set({ restTargetSec: e.target.value })}
          />
        </Field>
        <div className="-mt-3 flex gap-2">
          {REST_PRESETS.map((s) => (
            <Chip
              key={s}
              selected={draft.restTargetSec === String(s)}
              onClick={() => set({ restTargetSec: draft.restTargetSec === String(s) ? '' : String(s) })}
            >
              {s < 120 ? `${s}s` : `${s / 60} min`}
            </Chip>
          ))}
        </div>

        <Field label="Dica de execução">
          <TextArea
            value={draft.techniqueNote ?? ''}
            onChange={(e) => set({ techniqueNote: e.target.value })}
            placeholder="Ex.: descer até o fim, cotovelos fechados"
          />
        </Field>

        <Field label="Regulagem do aparelho">
          <TextInput
            value={draft.machineSetting ?? ''}
            onChange={(e) => set({ machineSetting: e.target.value })}
            placeholder="Ex.: banco 3, encosto M/-1"
          />
        </Field>

        <Button type="submit" variant="primary" disabled={!canSave} className="w-full">
          Salvar
        </Button>
        {exercise && (
          <Button variant="ghost" onClick={toggleArchived} className="w-full">
            {exercise.archived ? 'Reativar exercício' : 'Arquivar exercício'}
          </Button>
        )}
      </div>
    </form>
  )
}
