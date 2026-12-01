import { supabase } from './supabase'

// Descobre quem é a pessoa conectada:
//   admin   -> está na tabela admins (painel completo)
//   staff   -> está ligada a um profissional (só a própria agenda)
//   pending -> a conta existe, mas ainda não foi liberada
//   error   -> não foi possível consultar
export async function resolveRole(userId) {
  const { data: adm, error: e1 } = await supabase.from('admins').select('user_id').eq('user_id', userId).maybeSingle()
  if (e1) return { role: 'error' }
  if (adm) return { role: 'admin' }
  const { data: row, error: e2 } = await supabase
    .from('staff')
    .select('professional_id, professionals(name)')
    .eq('user_id', userId)
    .maybeSingle()
  if (e2) return { role: 'error' }
  if (row) return { role: 'staff', proId: row.professional_id, proName: row.professionals?.name || 'profissional' }
  return { role: 'pending' }
}
