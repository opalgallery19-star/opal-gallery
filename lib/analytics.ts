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

type EventType = 'page_view' | 'product_click' | 'add_to_cart'

interface TrackPayload {
  pagePath?: string
  productId?: string
  productTitle?: string
  userId?: string
  userName?: string | null  // ✅ جديد
}

async function trackEvent(eventType: EventType, payload: TrackPayload = {}) {
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (user?.email === 'zeyadekramy4@gmail.com') return

    await supabase.from('analytics_events').insert({
      event_type: eventType,
      session_id: getSessionId(),
      page_path: payload.pagePath ?? (typeof window !== 'undefined' ? window.location.pathname : null),
      product_id: payload.productId ?? null,
      product_title: payload.productTitle ?? null,
      user_id: payload.userId ?? null,
      user_name: payload.userName ?? null,  // ✅ جديد
    })
  } catch (err) {
    console.error('Analytics tracking failed:', err)
  }
}

export function trackPageView(pagePath?: string, userName?: string | null) {
  trackEvent('page_view', { pagePath, userName })  // ✅ userName جديد
}

export function trackProductClick(productId: string, productTitle?: string) {
  trackEvent('product_click', { productId, productTitle })
}

export function trackAddToCart(productId: string, productTitle?: string) {
  trackEvent('add_to_cart', { productId, productTitle })
}
