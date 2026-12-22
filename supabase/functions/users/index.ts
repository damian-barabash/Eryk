// Konta panelu. Logowanie nazwą użytkownika: w Auth konto ma techniczny adres <login>@panel.erykploplis.com.
// Własne hasło zmienia każdy; resztę robi tylko administrator.
import { caller, cors, json, service } from '../_shared/auth.ts'

const DOMAIN = 'panel.erykploplis.com'
const okPass = (p: unknown) => typeof p === 'string' && p.length >= 8 && p.length <= 72

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const me = await caller(req)
    if (!me.role || !me.id) return json({ error: 'Brak dostępu.' }, 403)
    const b = await req.json().catch(() => ({}))
    const sv = service()

    if (b.action === 'password') {
      const id = b.id ?? me.id
      if (id !== me.id && me.role !== 'admin') return json({ error: 'Brak dostępu.' }, 403)
      if (!okPass(b.password)) return json({ error: 'Hasło musi mieć co najmniej 8 znaków.' }, 400)
      const { error } = await sv.auth.admin.updateUserById(id, { password: b.password })
      return error ? json({ error: error.message }, 400) : json({ ok: true })
    }
    if (me.role !== 'admin') return json({ error: 'Brak dostępu.' }, 403)

    if (b.action === 'create') {
      const login = String(b.login ?? '').trim().toLowerCase()
      if (!/^[a-z0-9._-]{3,40}$/.test(login)) return json({ error: 'Login: 3–40 znaków, litery bez polskich znaków, cyfry, kropka lub myślnik.' }, 400)
      if (!okPass(b.password)) return json({ error: 'Hasło musi mieć co najmniej 8 znaków.' }, 400)
      const { data: taken } = await sv.from('profiles').select('id').eq('login', login).maybeSingle()
      if (taken) return json({ error: 'Taki login już istnieje.' }, 400)
      const { data, error } = await sv.auth.admin.createUser({ email: `${login}@${DOMAIN}`, password: b.password, email_confirm: true })
      if (error) return json({ error: error.message }, 400)
      const { error: e2 } = await sv.from('profiles').insert({ id: data.user.id, login, name: String(b.name ?? '').slice(0, 80), role: b.role === 'admin' ? 'admin' : 'editor' })
      if (e2) { await sv.auth.admin.deleteUser(data.user.id); return json({ error: e2.message }, 400) }
      return json({ id: data.user.id })
    }
    if (b.action === 'delete') {
      if (b.id === me.id) return json({ error: 'Nie można usunąć własnego konta.' }, 400)
      const { error } = await sv.auth.admin.deleteUser(b.id)
      return error ? json({ error: error.message }, 400) : json({ ok: true })
    }
    return json({ error: 'unknown action' }, 400)
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500)
  }
})
