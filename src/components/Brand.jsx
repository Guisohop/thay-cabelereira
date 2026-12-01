import { content } from '../content'
import { useCatalog } from '../lib/catalog'

// Logotipo: ícone (secador) + nome em letra cursiva + "CABELEIREIRA" espaçado.
// onDark: use quando o fundo for escuro.
export default function Brand({ href = '#inicio', size = 'md', onDark = false }) {
  const { shopName } = useCatalog()
  return (
    <a className={`brand brand--${size}${onDark ? ' brand--on-dark' : ''}`} href={href} aria-label={shopName}>
      {content.logo && <img className="brand__logo" src={content.logo} alt="" width="700" height="608" />}
      <span className="brand__text">
        <span className="brand__name">{shopName}</span>
        {content.tagline && <span className="brand__tag">{content.tagline}</span>}
      </span>
    </a>
  )
}
