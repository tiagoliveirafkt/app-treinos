import { Placeholder, ScreenHeader } from '../components/ScreenHeader.tsx'

export function HistoricoScreen() {
  return (
    <>
      <ScreenHeader title="Histórico" subtitle="Todos os treinos feitos" />
      <Placeholder phase={5}>
        Calendário estilo GitHub com os dias treinados, sequência atual e recorde, e a lista de
        sessões com o detalhe de cada uma.
      </Placeholder>
    </>
  )
}
