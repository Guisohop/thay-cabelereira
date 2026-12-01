import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'
import { content } from '../content'

const CatalogContext = createContext(null)

const EMPTY = { loading: true, error: '', settings: null, services: [], professionals: [], links: [], hours: [] }

// Busca uma vez os dados do banco e divide entre as seções (serviços, agendamento, contato).
export function CatalogProvider({ children }) {
  const [state, setState] = useState(EMPTY)
  const [pendingService, setPendingService] = useState(null)

  useEffect(() => {
    let alive = true
    if (!supabase) {
      setState({ ...EMPTY, loading: false, error: 'config' })
      return
    }
    ;(async () => {
      const [s, sv, p, l, h] = await Promise.all([
        supabase.from('settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('services').select('*').order('price'),
        supabase.from('professionals').select('*').order('name'),
        supabase.from('professional_services').select('*'),
        supabase.from('work_hours').select('*'),
      ])
      if (!alive) return
      const failed = s.error || sv.error || p.error || l.error || h.error
      setState({
        loading: false,
        error: failed ? 'load' : '',
        settings: s.data || null,
        services: sv.data || [],
        professionals: p.data || [],
        links: l.data || [],
        hours: h.data || [],
      })
    })()
    return () => {
      alive = false
    }
  }, [])

  // Chamado pelos botões "Agendar" da tabela de preços: leva ao formulário já com o serviço escolhido.
  const chooseService = useCallback((id) => {
    setPendingService({ id, at: Date.now() })
    document.getElementById('agendar')?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  const value = useMemo(() => {
    const errorText =
      state.error === 'config'
        ? 'O agendamento online ainda não foi configurado. Fale com a gente pelo WhatsApp.'
        : state.error === 'load'
          ? 'Não foi possível carregar os dados agora. Atualize a página ou fale com a gente pelo WhatsApp.'
          : ''
    return {
      ...state,
      errorText,
      shopName: state.settings?.shop_name || content.shopName,
      whatsapp: state.settings?.whatsapp || content.whatsapp,
      pendingService,
      chooseService,
    }
  }, [state, pendingService, chooseService])

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>
}

export const useCatalog = () => useContext(CatalogContext)
