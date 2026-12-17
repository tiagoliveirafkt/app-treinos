import { createBrowserRouter, Navigate } from 'react-router'
import { AppLayout } from './AppLayout.tsx'
import { HojeScreen } from '../screens/HojeScreen.tsx'
import { EvolucaoScreen } from '../screens/EvolucaoScreen.tsx'
import { HistoricoScreen } from '../screens/HistoricoScreen.tsx'
import { BibliotecaScreen } from '../screens/BibliotecaScreen.tsx'
import { PerfilScreen } from '../screens/PerfilScreen.tsx'

export const router = createBrowserRouter([
  {
    path: '/',
    Component: AppLayout,
    children: [
      { index: true, Component: HojeScreen },
      { path: 'evolucao', Component: EvolucaoScreen },
      { path: 'historico', Component: HistoricoScreen },
      { path: 'biblioteca', Component: BibliotecaScreen },
      { path: 'perfil', Component: PerfilScreen },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
