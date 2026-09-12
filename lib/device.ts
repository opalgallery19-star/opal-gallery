// ================================================================
// أدوات كشف نوع الجهاز والمتصفح — مستخدمة في رسائل "التثبيت" و"افتح في المتصفح"
// ================================================================

export function isIos(): boolean {
  if (typeof window === 'undefined') return false
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent)
}

export function isAndroid(): boolean {
  if (typeof window === 'undefined') return false
  return /android/i.test(window.navigator.userAgent)
}

export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // ✅ سفاري على الآيفون بيحط الخاصية دي لما يبقى متثبت
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
  )
}

// ✅ بيكشف لو المستخدم داخل من متصفح مدمج جوه أبلكيشن (فيسبوك، ماسنجر، إنستجرام، تيك توك...)
// المتصفحات دي بتحط بصمة مميزة جوه الـ User-Agent بتاعها
export function getInAppBrowserName(): 'facebook' | 'instagram' | 'messenger' | 'tiktok' | 'line' | null {
  if (typeof window === 'undefined') return null
  const ua = window.navigator.userAgent || ''

  if (/FBAN|FBAV|FB_IAB/i.test(ua)) {
    if (/Instagram/i.test(ua)) return 'instagram'
    if (/MESSENGER/i.test(ua)) return 'messenger'
    return 'facebook'
  }
  if (/Instagram/i.test(ua)) return 'instagram'
  if (/BytedanceWebview|TikTok/i.test(ua)) return 'tiktok'
  if (/Line\//i.test(ua)) return 'line'

  return null
}

// ✅ يحاول يفتح نفس الصفحة الحالية في المتصفح الأساسي (كروم على أندرويد / سفاري على آيفون)
// لازم يتنفذ جوه حدث ضغطة حقيقية من المستخدم (onClick) عشان يشتغل بأعلى نسبة نجاح
export function openInSystemBrowser(url?: string) {
  if (typeof window === 'undefined') return
  const targetUrl = url || window.location.href

  if (isAndroid()) {
    const cleanUrl = targetUrl.replace(/^https?:\/\//, '')
    const intentUrl = `intent://${cleanUrl}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(targetUrl)};end`
    window.location.href = intentUrl
    return
  }

  if (isIos()) {
    // ✅ متاح من iOS 17 وفوق — بيفتح الرابط في سفاري تحديداً
    window.location.href = targetUrl.replace(/^https?:\/\//, 'x-safari-https://')
    return
  }

  window.location.href = targetUrl
}
