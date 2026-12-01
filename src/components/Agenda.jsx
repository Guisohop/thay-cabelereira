import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { Icon } from './Icons'
import { fmtMin, maskPhone, money, onlyDigits, toISODate, waLink, waNumber } from '../lib/utils'
import { addDays, addMonths, monthGrid, parseISODate, sameDay, startOfDay, startOfWeek, titleFor, weekdayName } from '../lib/dates'
import './agenda.css'

// =====================================================================
//  AGENDA (painel admin e área da equipe)
//  Quatro visões: Dia, Semana, Mês e Próximos. Filtros por situação, busca
//  por cliente ou telefone e, no admin, filtro por profissional.
//  Clicar num agendamento abre os detalhes, com confirmar, cancelar e WhatsApp.
// =====================================================================

const VIEWS = [
  ['dia', 'Dia'],
  ['semana', 'Semana'],
  ['mes', 'Mês'],
  ['lista', 'Próximos'],
]

const FILTERS = [
  ['ativos', 'Ativos', (a) => a.status !== 'cancelled'],
  ['pending', 'Pendentes', (a) => a.status === 'pending'],
  ['confirmed', 'Confirmados', (a) => a.status === 'confirmed'],
  ['cancelled', 'Cancelados', (a) => a.status === 'cancelled'],
  ['todos', 'Todos', () => true],
]

const STATUS_LABEL = { pending: 'Pendente', confirmed: 'Confirmado', cancelled: 'Cancelado' }
const DOW = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
const EMPTY_TEXT = {
  dia: 'Nenhum agendamento neste dia.',
  semana: 'Nenhum agendamento nesta semana.',
  mes: 'Nenhum agendamento neste mês.',
  lista: 'Nenhum agendamento futuro.',
}
const STORE_KEY = 'agenda-view'

/* ------------------------------------------------------------ helpers */

const timeOf = (iso) => {
  const d = new Date(iso)
  return fmtMin(d.getHours() * 60 + d.getMinutes())
}
const norm = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const firstName = (s) => (s || '').trim().split(/\s+/)[0]
const plural = (n, one, many) => (n === 1 ? one : many)

function readView() {
  try {
    const v = window.localStorage.getItem(STORE_KEY)
    if (VIEWS.some(([k]) => k === v)) return v
  } catch {
    /* sem armazenamento: usa o padrão */
  }
  return 'dia'
}
function saveView(v) {
  try {
    window.localStorage.setItem(STORE_KEY, v)
  } catch {
    /* ignora */
  }
}

function useMedia(query) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setMatch(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [query])
  return match
}

// Período buscado no banco para cada visão (fim exclusivo)
function rangeFor(view, anchor) {
  const day = startOfDay(anchor)
  if (view === 'dia') return [day, addDays(day, 1)]
  if (view === 'semana') {
    const s = startOfWeek(day)
    return [s, addDays(s, 7)]
  }
  if (view === 'mes') {
    const weeks = monthGrid(day)
    return [weeks[0][0], addDays(weeks[weeks.length - 1][6], 1)]
  }
  return [startOfDay(new Date()), null]
}

function waText(a, shop, sender) {
  const who = sender ? `Aqui é ${sender}, da ${shop}` : `Aqui é da ${shop}`
  const what = a.services?.name || 'atendimento'
  const pro = a.professionals?.name ? ` com ${a.professionals.name}` : ''
  const when = new Date(a.starts_at).toLocaleString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
  const name = firstName(a.customer_name)
  if (a.status === 'cancelled')
    return `Olá ${name}! ${who}. Seu horário de ${what}${pro}, ${when}, foi cancelado. Se quiser remarcar, é só responder aqui.`
  if (a.status === 'confirmed')
    return `Olá ${name}! ${who}. Seu horário de ${what}${pro}, ${when}, está confirmado. Te esperamos!`
  return `Olá ${name}! ${who}. Passando para confirmar seu horário de ${what}${pro}, ${when}. Está tudo certo?`
}

/* -------------------------------------------------------- componentes */

function Actions({ a, busy, onConfirm, onCancel, href }) {
  return (
    <>
      {a.status === 'pending' && (
        <button type="button" className="ag-btn ag-btn--solid" disabled={busy} onClick={() => onConfirm(a)}>
          Confirmar
        </button>
      )}
      {a.status !== 'cancelled' && (
        <button type="button" className="ag-btn ag-btn--danger" disabled={busy} onClick={() => onCancel(a)}>
          Cancelar
        </button>
      )}
      <a className="ag-btn ag-btn--wa" href={href} target="_blank" rel="noreferrer">
        WhatsApp
      </a>
    </>
  )
}

function Card({ a, showPro, busy, onConfirm, onCancel, href }) {
  const past = new Date(a.ends_at) < new Date()
  return (
    <li className={`ag-card ${a.status}${past ? ' past' : ''}`}>
      <div className="ag-card__time">
        <strong>{timeOf(a.starts_at)}</strong>
        <small>até {timeOf(a.ends_at)}</small>
      </div>
      <div className="ag-card__info">
        <p className="ag-card__service">
          {a.services?.name || 'Serviço'}
          {a.services?.price != null && <span> · {money(a.services.price)}</span>}
        </p>
        <p className="ag-card__client">{a.customer_name}</p>
        <p className="ag-card__meta">
          {maskPhone(a.customer_phone)}
          {showPro && a.professionals?.name && <> · com {a.professionals.name}</>}
        </p>
        <span className={`ag-badge ${a.status}`}>{STATUS_LABEL[a.status]}</span>
      </div>
      <div className="ag-card__actions">
        <Actions a={a} busy={busy} onConfirm={onConfirm} onCancel={onCancel} href={href} />
      </div>
    </li>
  )
}

function Chip({ a, showPro, mini, onOpen }) {
  const name = firstName(a.customer_name)
  const detail = [a.services?.name, showPro ? a.professionals?.name : null].filter(Boolean).join(' · ')
  return (
    <button
      type="button"
      className={`ag-chip ${a.status}${mini ? ' ag-chip--mini' : ''}`}
      onClick={(e) => {
        e.stopPropagation()
        onOpen(a.id)
      }}
      aria-label={`${timeOf(a.starts_at)}, ${a.customer_name}, ${detail}, ${STATUS_LABEL[a.status]}`}
      title={`${timeOf(a.starts_at)} · ${a.customer_name}\n${detail}\n${STATUS_LABEL[a.status]}`}
    >
      <span className="ag-chip__line">
        <b>{timeOf(a.starts_at)}</b>
        <span>{name}</span>
      </span>
      {!mini && detail && <small>{detail}</small>}
    </button>
  )
}

function Detail({ a, showPro, busy, onClose, onConfirm, onCancel, href }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])
  const close = () => ref.current?.close()
  const start = new Date(a.starts_at)

  return (
    <dialog
      ref={ref}
      className="ag-dlg"
      aria-labelledby="ag-dlg-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) close() // clique fora da caixa
      }}
    >
      <div className="ag-dlg__box">
        <button type="button" className="ag-dlg__x" onClick={close} aria-label="Fechar">
          <Icon name="close" size={20} />
        </button>
        <p className="ag-dlg__when">
          {weekdayName(start)} · {timeOf(a.starts_at)} às {timeOf(a.ends_at)}
        </p>
        <h3 className="ag-dlg__title" id="ag-dlg-title">
          {a.customer_name}
        </h3>
        <span className={`ag-badge ${a.status}`}>{STATUS_LABEL[a.status]}</span>
        <dl className="ag-dlg__list">
          <div>
            <dt>Serviço</dt>
            <dd>
              {a.services?.name || '—'}
              {a.services?.duration_min ? ` (${a.services.duration_min} min)` : ''}
            </dd>
          </div>
          {a.services?.price != null && (
            <div>
              <dt>Valor</dt>
              <dd>{money(a.services.price)}</dd>
            </div>
          )}
          <div>
            <dt>WhatsApp</dt>
            <dd>{maskPhone(a.customer_phone)}</dd>
          </div>
          {showPro && a.professionals?.name && (
            <div>
              <dt>Profissional</dt>
              <dd>{a.professionals.name}</dd>
            </div>
          )}
        </dl>
        <div className="ag-dlg__actions">
          <Actions a={a} busy={busy} onConfirm={onConfirm} onCancel={onCancel} href={href} />
        </div>
      </div>
    </dialog>
  )
}

function Group({ date, items, emptyText, goDay, children }) {
  return (
    <section className="ag-group" aria-label={weekdayName(date)}>
      <h3 className="ag-group__head">
        <button type="button" className="ag-group__link" onClick={() => goDay(date)}>
          {weekdayName(date)}
        </button>
        {items.length > 0 && (
          <small>
            {items.length} {plural(items.length, 'agendamento', 'agendamentos')}
          </small>
        )}
      </h3>
      {items.length > 0 ? <ul className="ag-list">{children}</ul> : <p className="ag-empty">{emptyText}</p>}
    </section>
  )
}

function Legend({ text }) {
  if (text) return <p className="ag-legend">{text}</p>
  return (
    <p className="ag-legend" aria-hidden="true">
      <span className="pending">Pendente</span>
      <span className="confirmed">Confirmado</span>
      <span className="cancelled">Cancelado</span>
    </p>
  )
}

function WeekGrid({ days, byDay, today, showPro, goDay, onOpen }) {
  return (
    <div className="ag-week">
      {days.map((d, i) => {
        const items = byDay.get(toISODate(d)) || []
        return (
          <section key={i} className={`ag-wcol${sameDay(d, today) ? ' today' : ''}`} aria-label={weekdayName(d)}>
            <header className="ag-wcol__head">
              <span className="ag-wcol__dow">{DOW[i]}</span>
              <button type="button" className="ag-wcol__num" onClick={() => goDay(d)} aria-label={`Abrir ${weekdayName(d)}`}>
                {d.getDate()}
              </button>
              {items.length > 0 && <span className="ag-count">{items.length}</span>}
            </header>
            <div className="ag-wcol__body">
              {items.map((a) => (
                <Chip key={a.id} a={a} showPro={showPro} onOpen={onOpen} />
              ))}
              {items.length === 0 && <p className="ag-wcol__empty">Livre</p>}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function MonthGrid({ anchor, byDay, today, roomy, goDay, onOpen }) {
  const weeks = useMemo(() => monthGrid(anchor), [anchor])
  return (
    <div className={`ag-month${roomy ? '' : ' ag-month--compact'}`}>
      <div className="ag-month__head" aria-hidden="true">
        {DOW.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
      {weeks.map((week, wi) => (
        <div key={wi} className="ag-month__week">
          {week.map((d) => {
            const items = byDay.get(toISODate(d)) || []
            const n = items.length
            const cls = `${d.getMonth() !== anchor.getMonth() ? ' out' : ''}${sameDay(d, today) ? ' today' : ''}`
            const label = `${weekdayName(d)}${n ? `, ${n} ${plural(n, 'agendamento', 'agendamentos')}` : ', livre'}`
            if (!roomy) {
              const pending = items.some((a) => a.status === 'pending')
              return (
                <button key={d.getTime()} type="button" className={`ag-cell ag-cell--c${cls}`} onClick={() => goDay(d)} aria-label={label}>
                  <span className="ag-cell__num">{d.getDate()}</span>
                  {n > 0 && <span className={`ag-dot${pending ? ' pending' : ''}`}>{n}</span>}
                </button>
              )
            }
            return (
              <div key={d.getTime()} className={`ag-cell${cls}`} onClick={() => goDay(d)}>
                <div className="ag-cell__top">
                  <button
                    type="button"
                    className="ag-cell__num"
                    onClick={(e) => {
                      e.stopPropagation()
                      goDay(d)
                    }}
                    aria-label={label}
                  >
                    {d.getDate()}
                  </button>
                  {n > 0 && <span className="ag-count">{n}</span>}
                </div>
                {items.slice(0, 3).map((a) => (
                  <Chip key={a.id} a={a} mini onOpen={onOpen} />
                ))}
                {n > 3 && (
                  <button
                    type="button"
                    className="ag-more"
                    onClick={(e) => {
                      e.stopPropagation()
                      goDay(d)
                    }}
                  >
                    +{n - 3} mais
                  </button>
                )}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}

/* ----------------------------------------------------------- principal */

export default function Agenda({ professionalId = null, canFilterProfessional = false, shopName = '', senderName = '' }) {
  const [view, setViewState] = useState(readView)
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()))
  const [status, setStatus] = useState('ativos')
  const [pro, setPro] = useState('')
  const [q, setQ] = useState('')
  const [pros, setPros] = useState([])
  const [shopDb, setShopDb] = useState('')
  const [data, setData] = useState({ key: '', rows: [] })
  const [error, setError] = useState('')
  const [openId, setOpenId] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const reqId = useRef(0)
  const wide = useMedia('(min-width: 900px)')
  const roomy = useMedia('(min-width: 700px)')

  const [from, to] = useMemo(() => rangeFor(view, anchor), [view, anchor])
  const proFilter = professionalId || pro
  const key = `${view}|${from.getTime()}|${proFilter}`
  const today = startOfDay(new Date())
  const shop = shopName || shopDb || 'salão'

  // Profissionais (filtro do admin) e nome do salão (mensagem do WhatsApp)
  useEffect(() => {
    if (!supabase) return
    if (canFilterProfessional) {
      supabase
        .from('professionals')
        .select('id, name')
        .order('name')
        .then(({ data: list }) => setPros(list || []))
    }
    if (!shopName) {
      supabase
        .from('settings')
        .select('shop_name')
        .eq('id', 1)
        .maybeSingle()
        .then(({ data: s }) => s?.shop_name && setShopDb(s.shop_name))
    }
  }, [canFilterProfessional, shopName])

  const load = useCallback(async () => {
    const id = ++reqId.current
    let query = supabase
      .from('appointments')
      .select('*, services(name, price, duration_min), professionals(name)')
      .gte('starts_at', from.toISOString())
      .order('starts_at')
    if (to) query = query.lt('starts_at', to.toISOString())
    if (proFilter) query = query.eq('professional_id', proFilter)
    if (view === 'lista') query = query.limit(300)
    const { data: rows, error: err } = await query
    if (id !== reqId.current) return // chegou uma resposta mais nova
    if (err) {
      setError('Não foi possível carregar a agenda agora.')
      setData((d) => (d.key === key ? d : { key, rows: [] }))
      return
    }
    setError('')
    setData({ key, rows: rows || [] })
  }, [from, to, proFilter, view, key])

  useEffect(() => {
    load()
    const timer = setInterval(load, 60000) // novos agendamentos aparecem sozinhos
    return () => clearInterval(timer)
  }, [load])

  const loading = data.key !== key
  const rows = data.rows

  // busca por nome ou telefone, depois filtro por situação
  const base = useMemo(() => {
    const nq = norm(q.trim())
    const dq = onlyDigits(q)
    if (!nq) return rows
    return rows.filter((a) => norm(a.customer_name).includes(nq) || (dq.length >= 3 && onlyDigits(a.customer_phone).includes(dq)))
  }, [rows, q])

  const counts = useMemo(() => Object.fromEntries(FILTERS.map(([k, , fn]) => [k, base.filter(fn).length])), [base])
  const shown = useMemo(() => base.filter(FILTERS.find((f) => f[0] === status)[2]), [base, status])
  const byDay = useMemo(() => {
    const m = new Map()
    for (const a of shown) {
      const k = toISODate(new Date(a.starts_at))
      if (!m.has(k)) m.set(k, [])
      m.get(k).push(a)
    }
    return m
  }, [shown])

  const active = base.filter((a) => a.status !== 'cancelled')
  const pendingCount = active.filter((a) => a.status === 'pending').length
  const total = active.reduce((sum, a) => sum + Number(a.services?.price || 0), 0)
  const filtered = status !== 'ativos' || q.trim() !== '' || (canFilterProfessional && pro !== '')
  const showPro = canFilterProfessional && !pro

  /* ---- navegação ---- */
  const changeView = (v) => {
    setViewState(v)
    saveView(v)
  }
  const goDay = (d) => {
    setAnchor(startOfDay(d))
    changeView('dia')
  }
  const step = (dir) => setAnchor((a) => (view === 'mes' ? addMonths(a, dir) : addDays(a, dir * (view === 'semana' ? 7 : 1))))
  const atToday =
    view === 'dia'
      ? sameDay(anchor, today)
      : view === 'semana'
        ? sameDay(startOfWeek(anchor), startOfWeek(today))
        : view === 'mes'
          ? anchor.getMonth() === today.getMonth() && anchor.getFullYear() === today.getFullYear()
          : true
  const unit = { dia: 'dia', semana: 'semana', mes: 'mês' }[view]
  const clearFilters = () => {
    setStatus('ativos')
    setQ('')
    setPro('')
  }

  /* ---- ações ---- */
  async function changeStatus(a, next) {
    setBusyId(a.id)
    const { error: err } = await supabase.from('appointments').update({ status: next }).eq('id', a.id)
    setBusyId(null)
    if (err) {
      setError('Não foi possível atualizar. Tente de novo.')
      return
    }
    setOpenId(null)
    await load()
  }
  const confirmAppt = (a) => changeStatus(a, 'confirmed')
  const cancelAppt = (a) => {
    if (window.confirm(`Cancelar o horário de ${a.customer_name}?`)) changeStatus(a, 'cancelled')
  }
  const hrefFor = (a) => waLink(waNumber(a.customer_phone), waText(a, shop, senderName))
  const card = (a) => (
    <Card key={a.id} a={a} showPro={showPro} busy={busyId === a.id} onConfirm={confirmAppt} onCancel={cancelAppt} href={hrefFor(a)} />
  )

  const open = openId ? rows.find((a) => a.id === openId) : null
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(anchor), i))
  const listDays = [...byDay.keys()].sort()
  const nothing = !loading && shown.length === 0

  return (
    <div className="ag">
      <div className="ag__bar">
        <div className="ag__row ag__row--between">
          <div className="ag-seg" role="group" aria-label="Ver por">
            {VIEWS.map(([k, label]) => (
              <button key={k} type="button" aria-pressed={view === k} onClick={() => changeView(k)}>
                {label}
              </button>
            ))}
          </div>
          <label className="ag-search">
            <Icon name="search" size={18} />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar cliente ou telefone"
              aria-label="Buscar cliente ou telefone"
            />
          </label>
        </div>

        <div className="ag__row">
          {view !== 'lista' && (
            <div className="ag-nav">
              <button type="button" className="ag-iconbtn" onClick={() => step(-1)} aria-label={`Anterior (${unit})`}>
                <Icon name="prev" size={20} />
              </button>
              <button type="button" className="ag-today" aria-pressed={atToday} onClick={() => setAnchor(today)}>
                Hoje
              </button>
              <button type="button" className="ag-iconbtn" onClick={() => step(1)} aria-label={`Próximo (${unit})`}>
                <Icon name="next" size={20} />
              </button>
            </div>
          )}
          <h2 className="ag-title" aria-live="polite">
            {titleFor(view, anchor)}
          </h2>
          {view !== 'lista' && (
            <input
              type="date"
              className="ag-jump"
              value={toISODate(anchor)}
              onChange={(e) => e.target.value && setAnchor(parseISODate(e.target.value))}
              aria-label="Ir para a data"
            />
          )}
        </div>

        <div className="ag__row ag__row--between">
          <div className="ag-filters" role="group" aria-label="Filtrar por situação">
            {FILTERS.map(([k, label]) => (
              <button key={k} type="button" className="ag-fchip" aria-pressed={status === k} onClick={() => setStatus(k)}>
                {label}
                <span>{counts[k]}</span>
              </button>
            ))}
          </div>
          {canFilterProfessional && (
            <label className="ag-pro">
              <span>Profissional</span>
              <select value={pro} onChange={(e) => setPro(e.target.value)}>
                <option value="">Todos</option>
                {pros.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      <p className="ag-sum" aria-live="polite">
        {loading ? (
          'Carregando…'
        ) : active.length === 0 ? (
          'Nenhum agendamento ativo neste período.'
        ) : (
          <>
            <strong>{active.length}</strong> {plural(active.length, 'agendamento', 'agendamentos')}
            {pendingCount > 0 && (
              <>
                {' · '}
                <strong>{pendingCount}</strong> para confirmar
              </>
            )}
            {' · '}
            <strong>{money(total)}</strong> previstos
          </>
        )}
      </p>

      {error && (
        <div className="ag-alert" role="alert">
          {error}
          <button type="button" onClick={load}>
            Tentar de novo
          </button>
        </div>
      )}

      <div className={`ag-view${loading ? ' is-loading' : ''}`} aria-busy={loading}>
        {view === 'dia' && shown.length > 0 && <ul className="ag-list">{(byDay.get(toISODate(anchor)) || []).map(card)}</ul>}

        {view === 'semana' &&
          (wide ? (
            <WeekGrid days={weekDays} byDay={byDay} today={today} showPro={showPro} goDay={goDay} onOpen={setOpenId} />
          ) : (
            weekDays.map((d) => {
              const items = byDay.get(toISODate(d)) || []
              return (
                <Group key={d.getTime()} date={d} items={items} emptyText="Sem agendamentos." goDay={goDay}>
                  {items.map(card)}
                </Group>
              )
            })
          ))}

        {view === 'mes' && <MonthGrid anchor={anchor} byDay={byDay} today={today} roomy={roomy} goDay={goDay} onOpen={setOpenId} />}
        {view === 'mes' && !roomy && <Legend text="Ponto laranja: tem horário para confirmar. Ponto verde: tudo confirmado." />}
        {((view === 'mes' && roomy) || (view === 'semana' && wide)) && <Legend />}

        {view === 'lista' &&
          listDays.map((k) => {
            const items = byDay.get(k)
            return (
              <Group key={k} date={parseISODate(k)} items={items} goDay={goDay}>
                {items.map(card)}
              </Group>
            )
          })}

        {nothing && (
          <div className="ag-none">
            <p>{filtered ? 'Nenhum agendamento com esses filtros.' : EMPTY_TEXT[view]}</p>
            {filtered && (
              <button type="button" className="ag-btn ag-btn--ghost" onClick={clearFilters}>
                Limpar filtros
              </button>
            )}
          </div>
        )}
      </div>

      {open && (
        <Detail
          a={open}
          showPro={showPro}
          busy={busyId === open.id}
          onClose={() => setOpenId(null)}
          onConfirm={confirmAppt}
          onCancel={cancelAppt}
          href={hrefFor(open)}
        />
      )}
    </div>
  )
}
