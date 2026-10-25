import { supabase } from '@/lib/supabase'

const SESSION_KEY = 'opal_session_id'

function getSessionId(): string {
  if (typeof window === 'undefined') return 'server'
  let sessionId = localStorage.getItem(SESSION_KEY)
  if (!sessionId) {
    sessionId =
      crypto.randomUUID?.() ??
      `${Date.now()}-${Math.random().toString(36).slice(2)}`
    localStorage.setItem(SESSION_KEY, sessionId)
  }
  return sessionId
}


const GEO_KEY = 'opal_geo'
const SOURCE_KEY = 'opal_source'

// المكان التقريبي من /api/geo — بيتخزن في الجلسة فمبيتطلبش في كل صفحة
async function getGeo(): Promise<{ country: string | null; city: string | null }> {
  if (typeof window === 'undefined') return { country: null, city: null }
  try {
    const cached = sessionStorage.getItem(GEO_KEY)
    if (cached) return JSON.parse(cached)
    const res = await fetch('/api/geo', { cache: 'no-store' })
    if (!res.ok) return { country: null, city: null }
    const geo = await res.json()
    const value = { country: geo.country ?? null, city: geo.city ?? null }
    sessionStorage.setItem(GEO_KEY, JSON.stringify(value))
    return value
  } catch {
    return { country: null, city: null }
  }
}

function getDevice(): string | null {
  if (typeof navigator === 'undefined') return null
  const ua = navigator.userAgent
  if (/iPhone|iPad/i.test(ua)) return 'آيفون'
  if (/Android/i.test(ua)) return 'أندرويد'
  if (/Windows|Macintosh|Linux/i.test(ua)) return 'كمبيوتر'
  return 'جهاز'
}

// مصدر الزيارة بيتحدد مرة واحدة في أول صفحة في الجلسة
// (بعد كده الـ referrer بيبقى الموقع نفسه)
export function getSource(): string {
  if (typeof window === 'undefined') return 'دخول مباشر'
  const cached = sessionStorage.getItem(SOURCE_KEY)
  if (cached) return cached

  let source = 'دخول مباشر'
  const utm = new URLSearchParams(window.location.search).get('utm_source')
  const ref = document.referrer

  // المتصفحات الداخلية للتطبيقات (تيك توك، إنستجرام...) غالبًا مبتبعتش referrer،
  // فبنتعرف عليها من نوع المتصفح نفسه
  const ua = navigator.userAgent
  let inApp: string | null = null
  if (/musical_ly|BytedanceWebview|TikTok|trill/i.test(ua)) inApp = 'TikTok'
  else if (/Instagram/i.test(ua)) inApp = 'Instagram'
  else if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) inApp = 'Facebook'
  else if (/Snapchat/i.test(ua)) inApp = 'Snapchat'
  else if (/Twitter/i.test(ua)) inApp = 'Twitter'
  else if (/Pinterest/i.test(ua)) inApp = 'Pinterest'

  if (utm) {
    source = utm
  } else if (inApp) {
    source = inApp
  } else if (ref) {
    if (/instagram/i.test(ref)) source = 'Instagram'
    else if (/facebook|fb\./i.test(ref)) source = 'Facebook'
    else if (/google/i.test(ref)) source = 'Google'
    else if (/tiktok/i.test(ref)) source = 'TikTok'
    else {
      try {
        const host = new URL(ref).hostname
        if (host !== window.location.hostname) source = host
      } catch {
        /* ignore */
      }
    }
  }

  sessionStorage.setItem(SOURCE_KEY, source)
  return source
}

type EventType = 'page_view' | 'product_click' | 'add_to_cart'

interface TrackPayload {
  pagePath?: string
  productId?: string
  productTitle?: string
  userId?: string
  userName?: string | null
}

async function trackEvent(eventType: EventType, payload: TrackPayload = {}) {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (user?.email === 'zeyadekramy4@gmail.com') return

    const geo = await getGeo()

    await supabase.from('analytics_events').insert({
      event_type: eventType,
      session_id: getSessionId(),
      page_path: payload.pagePath ?? (typeof window !== 'undefined' ? window.location.pathname : null),
      product_id: payload.productId ?? null,
      product_title: payload.productTitle ?? null,
      user_id: payload.userId ?? user?.id ?? null,
      user_name: payload.userName ?? null,
      country: geo.country,
      city: geo.city,
      device: getDevice(),
      source: getSource(),
    })
  } catch (err) {
    console.error('Analytics tracking failed:', err)
  }
}

export function trackPageView(pagePath?: string, userName?: string | null) {
  trackEvent('page_view', { pagePath, userName })
}

export function trackProductClick(productId: string, productTitle?: string) {
  trackEvent('product_click', { productId, productTitle })
}

export function trackAddToCart(productId: string, productTitle?: string) {
  trackEvent('add_to_cart', { productId, productTitle })
}
