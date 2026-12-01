import { useCatalog } from '../lib/catalog'
import { waLink } from '../lib/utils'
import { Icon } from '../components/Icons'

export default function WhatsAppFab() {
  const { whatsapp } = useCatalog()
  return (
    <a
      className="fab"
      href={waLink(whatsapp, 'Olá! Gostaria de falar com a Thaynna.')}
      target="_blank"
      rel="noreferrer"
      aria-label="Falar no WhatsApp"
    >
      <Icon name="chat" size={28} />
    </a>
  )
}
