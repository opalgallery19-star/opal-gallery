// lib/supabase.ts
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// The public Supabase credentials, read once when this module loads.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// True only when both credentials exist. The app has to build and open on a
// machine that has no .env.local (a fresh clone, or a reviewer trying it out),
// so the UI can check this flag and the client below falls back to a stub
// instead of throwing.
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey)

export const SUPABASE_NOT_CONFIGURED_MESSAGE =
  'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local to load data.'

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

function createSupabaseClient(): SupabaseClient {
  // Without credentials, createClient throws "supabaseUrl is required" as soon as
  // this module is imported, which broke `next build` and every page that uses it.
  if (!supabaseUrl || !supabaseKey) return createUnconfiguredClient()

  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      storage: typeof window !== 'undefined' ? window.localStorage : undefined,
      lock: safeLock,
    },
    global: { fetch: fetchWithTimeout },
  })
}

// ── Stub client used when no credentials are configured ──────────────────────
// It answers in the same shape supabase-js does, but with an explicit error and
// empty data, so every caller follows its normal "request failed" path. The rest
// of the codebase already handles an error or empty data everywhere, so nothing
// else has to change.
function unconfiguredError() {
  return {
    message: SUPABASE_NOT_CONFIGURED_MESSAGE,
    details: '',
    hint: '',
    code: 'SUPABASE_NOT_CONFIGURED',
  }
}

function unconfiguredResult() {
  return {
    data: null,
    error: unconfiguredError(),
    count: null,
    status: 400,
    statusText: 'Supabase is not configured',
  }
}

// A chainable query (select().eq().single() ...) that can also be awaited,
// so existing call sites keep working unchanged.
function unconfiguredQuery(): any {
  const query: any = {
    then: (onFulfilled?: any, onRejected?: any) =>
      Promise.resolve(unconfiguredResult()).then(onFulfilled, onRejected),
    catch: (onRejected?: any) => Promise.resolve(unconfiguredResult()).catch(onRejected),
    finally: (onFinally?: any) => Promise.resolve(unconfiguredResult()).finally(onFinally),
  }

  const chainable = [
    'select', 'insert', 'update', 'delete', 'upsert',
    'eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'like', 'ilike', 'is', 'in',
    'contains', 'containedBy', 'overlaps', 'textSearch', 'or', 'not', 'filter', 'match',
    'order', 'limit', 'range', 'single', 'maybeSingle', 'csv', 'returns',
    'abortSignal', 'setHeader', 'throwOnError',
  ]
  for (const method of chainable) query[method] = () => query

  return query
}

function createUnconfiguredClient(): SupabaseClient {
  const channel: any = {
    on: () => channel,
    subscribe: () => channel,
    unsubscribe: () => 'ok',
  }

  // Auth calls resolve with empty sessions instead of throwing, so the UI simply
  // shows a signed-out visitor.
  const auth = {
    getSession: async () => ({ data: { session: null }, error: null }),
    getUser: async () => ({ data: { user: null }, error: null }),
    setSession: async () => ({ data: { user: null, session: null }, error: unconfiguredError() }),
    refreshSession: async () => ({ data: { user: null, session: null }, error: unconfiguredError() }),
    signInWithPassword: async () => ({ data: { user: null, session: null }, error: unconfiguredError() }),
    signUp: async () => ({ data: { user: null, session: null }, error: unconfiguredError() }),
    signInWithOAuth: async () => ({ data: { provider: '', url: null }, error: unconfiguredError() }),
    signOut: async () => ({ error: null }),
    exchangeCodeForSession: async () => ({ data: { user: null, session: null }, error: unconfiguredError() }),
    onAuthStateChange: () => ({
      data: { subscription: { id: 'unconfigured', unsubscribe: () => {} } },
    }),
  }

  const storage = {
    from: () => ({
      upload: async () => ({ data: null, error: unconfiguredError() }),
      download: async () => ({ data: null, error: unconfiguredError() }),
      remove: async () => ({ data: null, error: unconfiguredError() }),
      list: async () => ({ data: [], error: null }),
      getPublicUrl: () => ({ data: { publicUrl: '' } }),
    }),
  }

  return {
    from: () => unconfiguredQuery(),
    rpc: () => unconfiguredQuery(),
    auth,
    storage,
    channel: () => channel,
    removeChannel: async () => 'ok',
  } as unknown as SupabaseClient
}

export const supabase: SupabaseClient = createSupabaseClient()
