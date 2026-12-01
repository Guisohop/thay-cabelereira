import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

// Sem as variáveis de ambiente o site ainda abre; só o agendamento fica indisponível.
export const supabase = url && key ? createClient(url, key) : null
