import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { money, WEEKDAYS } from '../lib/utils'
import Agenda from '../components/Agenda'
import { resolveRole } from '../lib/role'
import './admin.css'

export default function Admin() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => meta.remove()
  }, [])

  useEffect(() => {
    if (!supabase) {
      setSession(null)
      return
    }
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  // sem login, o acesso é pela página única de entrada
  useEffect(() => {
    if (session === null) window.location.replace('/entrar')
  }, [session])

  return (
    <div className="adm">
      {(session === undefined || session === null) && (
        <div className="wrap">
          <p className="muted">Carregando…</p>
        </div>
      )}
      {session && <Guard session={session} />}
    </div>
  )
}

// Garante que só o administrador veja o painel. Quem não é vai para /entrar,
// que leva o funcionário à agenda dele ou avisa que o acesso não foi liberado.
function Guard({ session }) {
  const [role, setRole] = useState('loading')

  useEffect(() => {
    let alive = true
    resolveRole(session.user.id).then((r) => {
      if (!alive) return
      if (r.role === 'staff' || r.role === 'pending') return window.location.replace('/entrar')
      setRole(r.role)
    })
    return () => {
      alive = false
    }
  }, [session.user.id])

  if (role === 'admin') return <Panel />
  if (role === 'error') {
    return (
      <div className="wrap narrow">
        <div className="card">
          <h2>Não foi possível carregar</h2>
          <p className="muted">Atualize a página e tente de novo.</p>
          <button className="btn" onClick={() => supabase.auth.signOut()}>
            Sair
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className="wrap">
      <p className="muted">Carregando…</p>
    </div>
  )
}

function Panel() {
  const [tab, setTab] = useState('agenda')
  return (
    <>
      <header className="adm__top">
        <div className={`wrap bar${tab === 'agenda' ? ' wide' : ''}`}>
          <h1>Painel</h1>
          <nav>
            {[
              ['agenda', 'Agenda'],
              ['cadastros', 'Cadastros'],
              ['acessos', 'Acessos'],
              ['config', 'Configurações'],
            ].map(([k, label]) => (
              <button key={k} className={`tab ${tab === k ? 'sel' : ''}`} onClick={() => setTab(k)}>
                {label}
              </button>
            ))}
            <button className="tab" onClick={() => supabase.auth.signOut()}>
              Sair
            </button>
          </nav>
        </div>
      </header>
      <div className={`wrap${tab === 'agenda' ? ' wide' : ''}`}>
        {tab === 'agenda' && <Agenda canFilterProfessional />}
        {tab === 'cadastros' && <Cadastros />}
        {tab === 'acessos' && <Acessos />}
        {tab === 'config' && <Config />}
      </div>
    </>
  )
}

function Cadastros() {
  const [pros, setPros] = useState([])
  const [services, setServices] = useState([])
  const [links, setLinks] = useState([])
  const [hours, setHours] = useState([])
  const [pName, setPName] = useState('')
  const [sName, setSName] = useState('')
  const [sDur, setSDur] = useState(30)
  const [sPrice, setSPrice] = useState(0)

  const load = useCallback(async () => {
    const [p, s, l, h] = await Promise.all([
      supabase.from('professionals').select('*').order('name'),
      supabase.from('services').select('*').order('name'),
      supabase.from('professional_services').select('*'),
      supabase.from('work_hours').select('*').order('weekday').order('start_time'),
    ])
    setPros(p.data || [])
    setServices(s.data || [])
    setLinks(l.data || [])
    setHours(h.data || [])
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function addPro(e) {
    e.preventDefault()
    if (!pName.trim()) return
    await supabase.from('professionals').insert({ name: pName.trim() })
    setPName('')
    load()
  }

  async function addService(e) {
    e.preventDefault()
    if (!sName.trim()) return
    await supabase.from('services').insert({
      name: sName.trim(),
      duration_min: Number(sDur),
      price: Number(sPrice),
    })
    setSName('')
    load()
  }

  async function toggle(table, row) {
    await supabase.from(table).update({ active: !row.active }).eq('id', row.id)
    load()
  }

  async function toggleLink(pid, sid) {
    const has = links.some((l) => l.professional_id === pid && l.service_id === sid)
    if (has) {
      await supabase.from('professional_services').delete().eq('professional_id', pid).eq('service_id', sid)
    } else {
      await supabase.from('professional_services').insert({ professional_id: pid, service_id: sid })
    }
    load()
  }

  async function addHour(pid, weekday, start, end) {
    await supabase.from('work_hours').insert({ professional_id: pid, weekday, start_time: start, end_time: end })
    load()
  }

  async function delHour(id) {
    await supabase.from('work_hours').delete().eq('id', id)
    load()
  }

  return (
    <section>
      <div className="card">
        <h2>Serviços</h2>
        {services.map((s) => (
          <div key={s.id} className="line">
            <span className={s.active ? '' : 'muted'}>
              {s.name} · {s.duration_min} min · {money(s.price)}
            </span>
            <button className="btn sm ghost" onClick={() => toggle('services', s)}>
              {s.active ? 'Desativar' : 'Ativar'}
            </button>
          </div>
        ))}
        <form className="row" onSubmit={addService}>
          <input placeholder="Nome do serviço" value={sName} onChange={(e) => setSName(e.target.value)} />
          <input
            type="number"
            min="5"
            step="5"
            value={sDur}
            onChange={(e) => setSDur(e.target.value)}
            title="Duração (min)"
            style={{ width: 90 }}
          />
          <input
            type="number"
            min="0"
            step="0.01"
            value={sPrice}
            onChange={(e) => setSPrice(e.target.value)}
            title="Preço"
            style={{ width: 100 }}
          />
          <button className="btn sm">Adicionar</button>
        </form>
      </div>

      <div className="card">
        <h2>Profissionais</h2>
        {pros.map((p) => (
          <div key={p.id} className="prof">
            <div className="line">
              <strong className={p.active ? '' : 'muted'}>{p.name}</strong>
              <button className="btn sm ghost" onClick={() => toggle('professionals', p)}>
                {p.active ? 'Desativar' : 'Ativar'}
              </button>
            </div>
            <div className="chips">
              {services.map((s) => {
                const on = links.some((l) => l.professional_id === p.id && l.service_id === s.id)
                return (
                  <button key={s.id} className={`chip ${on ? 'sel' : ''}`} onClick={() => toggleLink(p.id, s.id)}>
                    {s.name}
                  </button>
                )
              })}
            </div>
            <Hours pro={p} hours={hours.filter((h) => h.professional_id === p.id)} onAdd={addHour} onDel={delHour} />
          </div>
        ))}
        <form className="row" onSubmit={addPro}>
          <input placeholder="Nome do profissional" value={pName} onChange={(e) => setPName(e.target.value)} />
          <button className="btn sm">Adicionar</button>
        </form>
      </div>
    </section>
  )
}

function Hours({ pro, hours, onAdd, onDel }) {
  const [wd, setWd] = useState(1)
  const [start, setStart] = useState('09:00')
  const [end, setEnd] = useState('19:00')
  return (
    <div className="hours">
      <small className="muted">Horários de trabalho</small>
      {hours.map((h) => (
        <div key={h.id} className="line small">
          <span>
            {WEEKDAYS[h.weekday]}: {h.start_time.slice(0, 5)}–{h.end_time.slice(0, 5)}
          </span>
          <button className="btn sm ghost" onClick={() => onDel(h.id)}>
            Remover
          </button>
        </div>
      ))}
      <div className="row">
        <select value={wd} onChange={(e) => setWd(Number(e.target.value))}>
          {WEEKDAYS.map((d, i) => (
            <option key={i} value={i}>
              {d}
            </option>
          ))}
        </select>
        <input type="time" value={start} onChange={(e) => setStart(e.target.value)} />
        <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
        <button className="btn sm" onClick={() => end > start && onAdd(pro.id, wd, start, end)}>
          + Horário
        </button>
      </div>
    </div>
  )
}

// Liga o e-mail de um funcionário (criado em Authentication > Users no Supabase) a um profissional.
function Acessos() {
  const [pros, setPros] = useState([])
  const [rows, setRows] = useState([])
  const [email, setEmail] = useState('')
  const [pid, setPid] = useState('')
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const [p, s] = await Promise.all([
      supabase.from('professionals').select('id, name, active').order('name'),
      supabase.from('staff').select('user_id, email, professional_id, created_at').order('created_at'),
    ])
    setPros(p.data || [])
    setRows(s.data || [])
    setPid((cur) => cur || p.data?.[0]?.id || '')
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function link(e) {
    e.preventDefault()
    setMsg(null)
    setBusy(true)
    const { error } = await supabase.rpc('link_staff', { p_email: email, p_professional: pid })
    setBusy(false)
    if (error) {
      const text =
        error.code === 'P0002'
          ? 'Não encontrei esse e-mail. Crie o usuário primeiro em Authentication > Users, no Supabase.'
          : error.code === '42501'
            ? 'Só administradores podem liberar acessos.'
            : 'Não foi possível liberar o acesso. Confira se o patch-funcionarios.sql foi executado no Supabase.'
      return setMsg({ ok: false, text })
    }
    setMsg({ ok: true, text: 'Acesso liberado. O funcionário já pode entrar em /funcionarios.' })
    setEmail('')
    load()
  }

  async function unlink(userId) {
    if (!window.confirm('Remover o acesso deste funcionário?')) return
    await supabase.from('staff').delete().eq('user_id', userId)
    load()
  }

  const nameOf = (id) => pros.find((p) => p.id === id)?.name || '—'

  return (
    <section>
      <div className="card">
        <h2>Acessos dos funcionários</h2>
        <p className="muted">
          Cada funcionário entra em <strong>/funcionarios</strong> com e-mail e senha e vê só a agenda do próprio
          profissional.
        </p>
        {rows.length === 0 && <p className="muted">Nenhum funcionário liberado ainda.</p>}
        {rows.map((r) => (
          <div key={r.user_id} className="line">
            <span>
              {r.email || 'sem e-mail'} · <strong>{nameOf(r.professional_id)}</strong>
            </span>
            <button className="btn sm ghost" onClick={() => unlink(r.user_id)}>
              Remover acesso
            </button>
          </div>
        ))}
      </div>

      <form className="card" onSubmit={link}>
        <h2>Liberar um funcionário</h2>
        <ol className="muted steps">
          <li>
            No Supabase, abra <strong>Authentication &gt; Users &gt; Add user</strong>, informe e-mail e senha e marque{' '}
            <strong>Auto Confirm User</strong>.
          </li>
          <li>Volte aqui, digite o mesmo e-mail e escolha o profissional.</li>
          <li>Envie ao funcionário o endereço /funcionarios, o e-mail e a senha.</li>
        </ol>
        {msg && <div className={msg.ok ? 'okmsg' : 'alert'}>{msg.text}</div>}
        <label>
          E-mail do funcionário
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Profissional
          <select value={pid} onChange={(e) => setPid(e.target.value)} required>
            {pros.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
                {p.active ? '' : ' (inativo)'}
              </option>
            ))}
          </select>
        </label>
        <button className="btn" disabled={busy || !pid}>
          {busy ? 'Liberando…' : 'Liberar acesso'}
        </button>
      </form>
    </section>
  )
}

function Config() {
  const [s, setS] = useState(null)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    supabase
      .from('settings')
      .select('*')
      .eq('id', 1)
      .single()
      .then(({ data }) => setS(data))
  }, [])

  async function save(e) {
    e.preventDefault()
    const { error } = await supabase
      .from('settings')
      .update({
        shop_name: s.shop_name,
        whatsapp: s.whatsapp.replace(/\D/g, ''),
        slot_step_min: Number(s.slot_step_min),
        max_days_ahead: Number(s.max_days_ahead),
      })
      .eq('id', 1)
    setMsg(error ? 'Erro ao salvar.' : 'Salvo!')
  }

  if (!s) return null
  return (
    <form className="card" onSubmit={save}>
      <h2>Configurações</h2>
      <label>
        Nome do estabelecimento
        <input value={s.shop_name} onChange={(e) => setS({ ...s, shop_name: e.target.value })} />
      </label>
      <label>
        WhatsApp do estabelecimento (com 55 e DDD, só números)
        <input value={s.whatsapp} onChange={(e) => setS({ ...s, whatsapp: e.target.value })} />
      </label>
      <label>
        Intervalo entre horários (min)
        <input
          type="number"
          min="5"
          step="5"
          value={s.slot_step_min}
          onChange={(e) => setS({ ...s, slot_step_min: e.target.value })}
        />
      </label>
      <label>
        Agendar com até quantos dias de antecedência
        <input
          type="number"
          min="1"
          value={s.max_days_ahead}
          onChange={(e) => setS({ ...s, max_days_ahead: e.target.value })}
        />
      </label>
      <button className="btn">Salvar</button>
      {msg && <p className="muted">{msg}</p>}
    </form>
  )
}
