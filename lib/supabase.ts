// lib/supabase.ts
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

// ✅ حل مشكلة "اللودينج بيفضل يلف لحد ما أعمل ريفريش":
// supabase-js بيستخدم navigator.locks عشان ينسّق الـ auth بين التابات.
// لو القفل اتعلق (تاب تاني ماسكه / session قديم) كل طلب للداتابيز بيستنى
// للأبد. هنا بنستنى القفل 3 ثواني بس، ولو ماتفتحش بنكمل من غير قفل.
async function safeLock<R>(
  name: string,
  _acquireTimeout: number,
  fn: () => Promise<R>
): Promise<R> {
  if (typeof navigator === 'undefined' || !navigator.locks) return fn()

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3000)
  try {
    return await navigator.locks.request(name, { signal: controller.signal }, async () => {
      clearTimeout(timer)
      return fn()
    })
  } catch (e: any) {
    if (e?.name === 'AbortError') return fn()
    throw e
  } finally {
    clearTimeout(timer)
  }
}

// ✅ أي طلب للسيرفر بيتقطع بعد 15 ثانية بدل ما يفضل معلّق للأبد
const fetchWithTimeout: typeof fetch = (input, init) => {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  const outer = init?.signal
  if (outer) {
    if (outer.aborted) controller.abort()
    else outer.addEventListener('abort', () => controller.abort(), { once: true })
  }
  return fetch(input, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer))
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
    lock: safeLock,
  },
  global: { fetch: fetchWithTimeout },
})
