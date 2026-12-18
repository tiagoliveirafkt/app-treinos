import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from './AppLayout.tsx'
import { HojeScreen } from '../screens/HojeScreen.tsx'
import { HistoricoScreen } from '../screens/HistoricoScreen.tsx'
import { BibliotecaScreen } from '../screens/BibliotecaScreen.tsx'
import { ExerciseFormScreen } from '../screens/ExerciseFormScreen.tsx'
import { FichasScreen } from '../screens/FichasScreen.tsx'
import { FichaEditScreen } from '../screens/FichaEditScreen.tsx'
import { PerfilScreen } from '../screens/PerfilScreen.tsx'
import { SessionScreen } from '../screens/SessionScreen.tsx'
import { SessionExerciseScreen } from '../screens/SessionExerciseScreen.tsx'
import { SessionSummaryScreen } from '../screens/SessionSummaryScreen.tsx'

export const router = createBrowserRouter([
  {
    path: '/',
    Component: AppLayout,
    children: [
      { index: true, Component: HojeScreen },
      { path: 'treino/:sessionId', Component: SessionScreen },
      { path: 'treino/:sessionId/:itemId', Component: SessionExerciseScreen },
      // Telas com gráficos carregam sob demanda: o Recharts não pesa na abertura do app.
      { path: 'evolucao', lazy: async () => ({ Component: (await import('../screens/EvolucaoScreen.tsx')).EvolucaoScreen }) },
      {
        path: 'evolucao/exercicio/:id',
        lazy: async () => ({ Component: (await import('../screens/ExerciseDetailScreen.tsx')).ExerciseDetailScreen }),
      },
      { path: 'historico', Component: HistoricoScreen },
      { path: 'historico/:sessionId', Component: SessionSummaryScreen },
      { path: 'biblioteca', Component: BibliotecaScreen },
      { path: 'biblioteca/exercicios/novo', Component: ExerciseFormScreen },
      { path: 'biblioteca/exercicios/:id', Component: ExerciseFormScreen },
      { path: 'biblioteca/fichas', Component: FichasScreen },
      { path: 'biblioteca/fichas/:id', Component: FichaEditScreen },
      { path: 'perfil', Component: PerfilScreen },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
