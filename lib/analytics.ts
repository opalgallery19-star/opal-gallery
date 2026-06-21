import { supabase } from '@/lib/supabase'

// ================================================================
// نظام تتبع الزيارات والضغطات (Analytics)
// ================================================================
// الفكرة: كل زائر بييتولد له "session_id" فريد يتخزن في المتصفح
// (localStorage) عشان نقدر نحسب "زوار مختلفين" مش بس "عدد زيارات"
// ================================================================

const SESSION_KEY = 'opal_session_id'

/**
 * يرجع session_id الخاص بالزائر الحالي، ولو معندوش واحد يعمله
 */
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
}

/**
 * الدالة الأساسية لتسجيل أي حدث. متبقاش بتستخدمها مباشرة عادة،
 * استخدم الدوال الجاهزة تحت (trackPageView, trackProductClick, trackAddToCart)
 */
async function trackEvent(eventType: EventType, payload: TrackPayload = {}) {
  try {
    await supabase.from('analytics_events').insert({
      event_type: eventType,
      session_id: getSessionId(),
      page_path: payload.pagePath ?? (typeof window !== 'undefined' ? window.location.pathname : null),
      product_id: payload.productId ?? null,
      product_title: payload.productTitle ?? null,
      user_id: payload.userId ?? null,
    })
  } catch (err) {
    // ماينفعش تتبع الزيارات يبوّظ تجربة المستخدم لو فشل
    console.error('Analytics tracking failed:', err)
  }
}

/**
 * سجّل زيارة صفحة. استخدمها في useEffect جوه أي صفحة عاوز تتبعها،
 * أو في الـ layout الرئيسي عشان تتبع كل الصفحات تلقائياً.
 *
 * مثال:
 *   useEffect(() => { trackPageView() }, [])
 */
export function trackPageView(pagePath?: string) {
  trackEvent('page_view', { pagePath })
}

/**
 * سجّل ضغطة على منتج معين (مثلاً لما المستخدم يدخل على صفحة منتج
 * أو يضغط على كارت المنتج في المتجر)
 *
 * مثال:
 *   <div onClick={() => trackProductClick(product.id, product.title)}>
 */
export function trackProductClick(productId: string, productTitle?: string) {
  trackEvent('product_click', { productId, productTitle })
}

/**
 * سجّل ضغطة "أضف للسلة" على منتج معين
 *
 * مثال:
 *   <Button onClick={() => { trackAddToCart(product.id, product.title); addToCart(product) }}>
 */
export function trackAddToCart(productId: string, productTitle?: string) {
  trackEvent('add_to_cart', { productId, productTitle })
}
