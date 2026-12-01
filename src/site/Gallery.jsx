import { useEffect, useRef, useState } from 'react'
import { content } from '../content'
import { Icon } from '../components/Icons'
import Placeholder from '../components/Placeholder'

const PLACEHOLDERS = ['Ambiente', 'Cortes', 'Coloração', 'Tratamentos', 'Penteados', 'Detalhes']

// Aceita tanto { src, label, alt } quanto só o caminho da foto.
const normalize = (item) => (typeof item === 'string' ? { src: item, label: '', alt: '' } : item)

function Lightbox({ photos, index, onClose, onMove }) {
  const ref = useRef(null)
  const touchX = useRef(null)
  const photo = photos[index]

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const close = () => ref.current?.close()

  const onKeyDown = (e) => {
    if (e.key === 'ArrowLeft') onMove(-1)
    if (e.key === 'ArrowRight') onMove(1)
  }
  const onTouchEnd = (e) => {
    if (touchX.current === null) return
    const dx = e.changedTouches[0].clientX - touchX.current
    touchX.current = null
    if (Math.abs(dx) > 50) onMove(dx < 0 ? 1 : -1)
  }

  return (
    <dialog
      ref={ref}
      className="lb"
      aria-label="Foto ampliada"
      onClose={onClose}
      onKeyDown={onKeyDown}
      onClick={(e) => {
        // clicar fora da foto e dos botões fecha
        if (!e.target.closest('.lb__figure, .lb__btn')) close()
      }}
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX
      }}
      onTouchEnd={onTouchEnd}
    >
      <button type="button" className="lb__btn lb__close" onClick={close} aria-label="Fechar" autoFocus>
        <Icon name="close" size={22} />
      </button>
      {photos.length > 1 && (
        <>
          <button type="button" className="lb__btn lb__prev" onClick={() => onMove(-1)} aria-label="Foto anterior">
            <Icon name="prev" size={24} />
          </button>
          <button type="button" className="lb__btn lb__next" onClick={() => onMove(1)} aria-label="Próxima foto">
            <Icon name="next" size={24} />
          </button>
        </>
      )}
      <div className="lb__stage">
        <figure className="lb__figure">
          <img className="lb__img" src={photo.src} alt={photo.alt || photo.label} />
          <figcaption className="lb__cap">
            {photo.label && <strong>{photo.label}</strong>}
            <span className="lb__count">
              {index + 1} / {photos.length}
            </span>
          </figcaption>
        </figure>
      </div>
    </dialog>
  )
}

export default function Gallery() {
  const [open, setOpen] = useState(null)
  if (!content.show.gallery) return null

  const photos = content.gallery.map(normalize)
  const { instagram } = content
  const move = (step) => setOpen((i) => (i + step + photos.length) % photos.length)

  return (
    <section className="section galeria" id="galeria">
      <div className="wrap">
        <header className="menu__head">
          <h2 className="display">Galeria</h2>
          <p className="menu__lead">
            {content.texts.gallery}
            {photos.length > 0 && ' Toque em uma foto para ampliar.'}
          </p>
        </header>

        <ul className="gallery">
          {photos.length > 0
            ? photos.map((p, i) => (
                <li key={p.src}>
                  <button
                    type="button"
                    className="gallery__item"
                    onClick={() => setOpen(i)}
                    aria-label={`Ampliar foto${p.alt || p.label ? `: ${p.alt || p.label}` : ''}`}
                  >
                    <img src={p.src} alt="" loading="lazy" decoding="async" />
                    {p.label && <span className="gallery__tag">{p.label}</span>}
                    <span className="gallery__zoom">
                      <Icon name="zoom" size={20} />
                    </span>
                  </button>
                </li>
              ))
            : PLACEHOLDERS.map((label) => (
                <li key={label} className="gallery__ph">
                  <Placeholder label={label} mark={false} />
                </li>
              ))}
        </ul>

        {instagram && (
          <p className="gallery__more">
            <a className="btn btn--primary" href={`https://instagram.com/${instagram}`} target="_blank" rel="noreferrer">
              <Icon name="instagram" size={20} />
              Ver mais no Instagram
            </a>
          </p>
        )}
      </div>

      {open !== null && photos[open] && <Lightbox photos={photos} index={open} onClose={() => setOpen(null)} onMove={move} />}
    </section>
  )
}
