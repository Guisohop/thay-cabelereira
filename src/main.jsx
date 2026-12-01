import React, { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/600.css'
import '@fontsource/cormorant-garamond/700.css'
import '@fontsource/cormorant-garamond/500-italic.css'
import '@fontsource/great-vibes/400.css'
import '@fontsource/bodoni-moda/400.css'
import '@fontsource/bodoni-moda/500.css'
import '@fontsource/bodoni-moda/400-italic.css'
import '@fontsource/bodoni-moda/500-italic.css'
import '@fontsource/jost/400.css'
import '@fontsource/jost/500.css'
import '@fontsource/jost/600.css'
import './styles/base.css'

// O site, o painel admin, a área da equipe e a tela de entrada (/entrar) são carregados
// separadamente: o visitante do site não baixa o código do admin nem o da equipe.
const Site = lazy(() => import('./site/Site.jsx'))
const Admin = lazy(() => import('./admin/Admin.jsx'))
const Staff = lazy(() => import('./staff/Staff.jsx'))
const Entrar = lazy(() => import('./auth/Entrar.jsx'))

const path = window.location.pathname
const Page = path.startsWith('/admin')
  ? Admin
  : path.startsWith('/funcionarios')
    ? Staff
    : path.startsWith('/entrar')
      ? Entrar
      : Site

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  </React.StrictMode>
)
