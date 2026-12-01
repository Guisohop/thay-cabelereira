import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { CatalogProvider, useCatalog } from '../lib/catalog'
import Brand from '../components/Brand'
import AgendaView from '../components/Agenda'
import { resolveRole } from '../lib/role'
import { Login, Notice } from './Login'
import '../site/site.css'
import './staff.css'

// Área da equipe: cada funcionário entra com e-mail e senha e vê só a agenda do próprio profissional.
// O acesso é liberado pelo administrador (painel /admin, aba "Acessos").
export default function Staff() {
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  return (
    <CatalogProvider>
      <StaffApp />
    </CatalogProvider>
  )
}

function StaffApp() {
  const { shopName } = useCatalog()
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    document.title = `Área da equipe | ${shopName}`
  }, [shopName])

  useEffect(() => {
    if (!supabase) {
      setSession(null)
      return
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <p className="stf-loading">Carregando…</p>
  if (session === null) return <Login />
  return <Gate session={session} />
}

/* ------------------------------------------- quem é este usuário? */

function Gate({ session }) {
  const [state, setState] = useState({ role: 'loading' })

  useEffect(() => {
    let alive = true
    resolveRole(session.user.id).then((r) => {
      if (!alive) return
      if (r.role === 'admin') return window.location.replace('/admin') // administrador vai direto ao painel
      setState(r)
    })
    return () => {
      alive = false
    }
  }, [session.user.id])

  if (state.role === 'loading' || state.role === 'admin') return <p className="stf-loading">Carregando…</p>
  if (state.role === 'staff') return <Agenda proId={state.proId} proName={state.proName} email={session.user.email} />
  return <Notice kind={state.role} email={session.user.email} />
}

/* --------------------------------------------------------- agenda */

function Agenda({ proId, proName, email }) {
  const { shopName } = useCatalog()
  const firstName = proName.split(' ')[0]

  return (
    <div className="stf">
      <header className="stf__top">
        <div className="stf__bar">
          <Brand href="/" />
          <div className="stf__user">
            <span className="stf__who">
              <strong>{firstName}</strong>
              <small>{email}</small>
            </span>
            <button className="btn btn--line btn--sm" onClick={() => supabase.auth.signOut()}>
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="stf__main">
        <div className="stf__hello">
          <h1>Olá, {firstName}!</h1>
          <p className="stf-muted">Esta é a sua agenda na {shopName}.</p>
        </div>

        <div className="stf__agenda">
          <AgendaView professionalId={proId} shopName={shopName} senderName={firstName} />
        </div>

        <p className="stf-muted stf__foot">
          A agenda atualiza sozinha a cada minuto. Precisa de ajuda? Fale com o administrador.
        </p>
      </main>
    </div>
  )
}
