import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from './AppLayout.tsx'
import { HojeScreen } from '../screens/HojeScreen.tsx'
import { EvolucaoScreen } from '../screens/EvolucaoScreen.tsx'
import { HistoricoScreen } from '../screens/HistoricoScreen.tsx'
import { BibliotecaScreen } from '../screens/BibliotecaScreen.tsx'
import { ExerciseFormScreen } from '../screens/ExerciseFormScreen.tsx'
import { FichasScreen } from '../screens/FichasScreen.tsx'
import { FichaEditScreen } from '../screens/FichaEditScreen.tsx'
import { PerfilScreen } from '../screens/PerfilScreen.tsx'
import { SessionScreen } from '../screens/SessionScreen.tsx'
import { SessionExerciseScreen } from '../screens/SessionExerciseScreen.tsx'

export const router = createBrowserRouter([
  {
    path: '/',
    Component: AppLayout,
    children: [
      { index: true, Component: HojeScreen },
      { path: 'treino/:sessionId', Component: SessionScreen },
      { path: 'treino/:sessionId/:itemId', Component: SessionExerciseScreen },
      { path: 'evolucao', Component: EvolucaoScreen },
      { path: 'historico', Component: HistoricoScreen },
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
