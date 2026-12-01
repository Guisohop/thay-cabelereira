import { content } from '../content'

// Espaço reservado enquanto não há foto: champanhe com o ícone da marca.
export default function Placeholder({ label, mark = true }) {
  return (
    <div className="ph" aria-hidden="true">
      {mark && content.logo && <img className="ph__mark" src={content.logo} alt="" />}
      {label && <span className="ph__label">{label}</span>}
    </div>
  )
}
