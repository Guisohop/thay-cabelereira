import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useCatalog } from '../lib/catalog'
import { content } from '../content'
import Brand from '../components/Brand'
import { Icon } from '../components/Icons'

export function Login({
  eyebrow = 'Área da equipe',
  title = 'Sua agenda, sempre à mão.',
  text = 'Veja os clientes do dia, confirme horários e chame no WhatsApp em poucos toques.',
  formText,
}) {
  const { shopName } = useCatalog()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (!supabase) return setError('O sistema ainda não foi configurado. Fale com o administrador.')
    setBusy(true)
    setError('')
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (err) {
      setError(
        err.status === 429
          ? 'Muitas tentativas seguidas. Aguarde um minuto e tente de novo.'
          : 'E-mail ou senha incorretos.'
      )
    }
  }

  return (
    <main className="stf-login">
      <aside className="stf-login__side" style={content.hero.image ? { '--side-img': `url(${content.hero.image})` } : undefined}>
        <Brand href="/" size="lg" onDark />
        <div className="stf-login__pitch">
          <p className="stf-login__eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p>{text}</p>
        </div>
        <a className="stf-login__back" href="/">
          ← Voltar ao site
        </a>
      </aside>

      <section className="stf-login__panel">
        <form className="stf-card" onSubmit={submit} noValidate={false}>
          <span className="stf-card__icon" aria-hidden="true">
            <Icon name="lock" size={24} />
          </span>
          <h2>Entrar</h2>
          <p className="stf-muted">{formText || `Acesso exclusivo para funcionários da ${shopName}.`}</p>

          {error && (
            <div className="stf-alert" role="alert">
              {error}
            </div>
          )}

          <label className="stf-field">
            <span>E-mail</span>
            <input
              type="email"
              autoComplete="username"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@email.com"
              required
            />
          </label>

          <label className="stf-field">
            <span>Senha</span>
            <div className="stf-pass">
              <input
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button type="button" className="stf-pass__toggle" onClick={() => setShow(!show)} aria-pressed={show}>
                {show ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
          </label>

          <button className="btn btn--primary btn--block" disabled={busy}>
            {busy ? 'Entrando…' : 'Entrar'}
          </button>

          <p className="stf-help">Esqueceu a senha ou ainda não tem acesso? Fale com o administrador do salão.</p>
        </form>
      </section>
    </main>
  )
}

/* ---------------------------------------------------- avisos de acesso */

const NOTICES = {
  pending: {
    title: 'Acesso ainda não liberado',
    text: 'Sua conta existe, mas ainda não foi ligada a um profissional nem ao painel. Peça ao administrador para liberar o seu acesso.',
  },
  error: {
    title: 'Não foi possível carregar',
    text: 'Atualize a página e tente de novo. Se continuar, avise o administrador.',
  },
}

export function Notice({ kind, email }) {
  const n = NOTICES[kind] || NOTICES.error
  return (
    <main className="stf-notice">
      <div className="stf-card">
        <h2>{n.title}</h2>
        <p className="stf-muted">{n.text}</p>
        {email && <p className="stf-muted">Conectado como {email}</p>}
        <div className="stf-row">
          <button className="btn btn--ghost" onClick={() => supabase.auth.signOut()}>
            Sair
          </button>
          <a className="btn btn--line" href="/">
            Voltar ao site
          </a>
        </div>
      </div>
    </main>
  )
}
