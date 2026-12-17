import { Placeholder, ScreenHeader } from '../components/ScreenHeader.tsx'

export function EvolucaoScreen() {
  return (
    <>
      <ScreenHeader title="Evolução" subtitle="Força, volume e frequência ao longo do tempo" />
      <Placeholder phase={5}>
        Indicadores gerais e por exercício, gráficos de força e volume, recordes pessoais e séries
        por grupo muscular.
      </Placeholder>
    </>
  )
}
