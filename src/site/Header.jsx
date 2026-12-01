import { useEffect, useState } from 'react'
import { content } from '../content'
import Brand from '../components/Brand'
import { Icon } from '../components/Icons'

const { show } = content

const LINKS = [
  ['inicio', 'Início'],
  ['servicos', 'Serviços'],
  ['agendar', 'Agendar'],
  show.team && ['equipe', 'Thaynna'],
  show.products && ['produtos', 'Produtos'],
  ['sobre', 'O espaço'],
  show.gallery && ['galeria', 'Galeria'],
  ['contato', 'Contato'],
].filter(Boolean)

export default function Header() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <header className="hdr">
      <div className="hdr__bar">
        <a
          className="hdr__insta"
          href={`https://instagram.com/${content.instagram}`}
          target="_blank"
          rel="noreferrer"
        >
          <Icon name="instagram" size={18} />
          @{content.instagram}
        </a>
        <Brand />
        <div className="hdr__right">
          <a className="hdr__book" href="#agendar">
            Agendar
          </a>
          <button
            className="hdr__menu"
            type="button"
            aria-expanded={open}
            aria-controls="menu-lateral"
            onClick={() => setOpen(true)}
          >
            <span className="hdr__menu-text">Menu</span>
            <span className="hdr__burger" aria-hidden="true">
              <i />
              <i />
            </span>
          </button>
        </div>
      </div>

      <div className={`drawer${open ? ' is-open' : ''}`} aria-hidden={!open}>
        <button className="drawer__veil" type="button" tabIndex={-1} aria-label="Fechar menu" onClick={() => setOpen(false)} />
        <nav id="menu-lateral" className="drawer__panel" aria-label="Principal" inert={open ? undefined : ''}>
          <button className="drawer__close" type="button" onClick={() => setOpen(false)} aria-label="Fechar menu">
            <Icon name="close" size={20} />
          </button>
          <ul className="drawer__list">
            {LINKS.map(([id, label]) => (
              <li key={id}>
                <a className="drawer__link" href={`#${id}`} onClick={() => setOpen(false)}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
          <a className="drawer__staff" href="/entrar">
            <Icon name="lock" size={16} />
            Área da equipe
          </a>
        </nav>
      </div>
    </header>
  )
}
