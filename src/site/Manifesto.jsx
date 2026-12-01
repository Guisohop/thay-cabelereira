import { content } from '../content'

// Frase de apresentação com formas (futuras fotos) entre as palavras.
export default function Manifesto() {
  const parts = content.manifesto
  if (!parts?.length) return null
  return (
    <section className="manifesto" aria-label="Apresentação">
      <p className="manifesto__text">
        {parts.map((p, i) => (
          <span key={i}>
            {p.text}{' '}{' '}
          </span>
        ))}
      </p>
      <a className="link-line" href="#servicos">
        Ver serviços e preços
      </a>
    </section>
  )
}
