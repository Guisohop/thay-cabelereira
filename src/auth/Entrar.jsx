import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { CatalogProvider, useCatalog } from '../lib/catalog'
import { resolveRole } from '../lib/role'
import { Login, Notice } from '../staff/Login'
import '../site/site.css'
import '../staff/staff.css'

// Porta de entrada única (/entrar): é o botão "Área da equipe" do site.
// Depois do login, cada pessoa vai para o lugar certo:
//   administrador -> /admin   |   funcionário -> /funcionarios
export default function Entrar() {
  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  return (
    <CatalogProvider>
      <EntrarApp />
    </CatalogProvider>
  )
}

function EntrarApp() {
  const { shopName } = useCatalog()
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    document.title = `Entrar | ${shopName}`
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
  if (session === null) {
    return (
      <Login
        eyebrow="Acesso restrito"
        title="Bem-vindo de volta."
        text="Funcionários veem a própria agenda. O administrador acessa o painel completo."
        formText={`Acesso exclusivo para a equipe e a administração da ${shopName}.`}
      />
    )
  }
  return <Redirect session={session} />
}

function Redirect({ session }) {
  const [state, setState] = useState({ role: 'loading' })

  useEffect(() => {
    let alive = true
    resolveRole(session.user.id).then((r) => {
      if (!alive) return
      if (r.role === 'admin') return window.location.replace('/admin')
      if (r.role === 'staff') return window.location.replace('/funcionarios')
      setState(r)
    })
    return () => {
      alive = false
    }
  }, [session.user.id])

  if (state.role === 'loading' || state.role === 'admin' || state.role === 'staff') {
    return <p className="stf-loading">Entrando…</p>
  }
  return <Notice kind={state.role} email={session.user.email} />
}
