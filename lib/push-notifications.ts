// lib/push-notifications.ts
//
// أدوات جانب المتصفح للتعامل مع إشعارات Push:
// - تسجيل الـ service worker
// - طلب إذن المستخدم
// - حفظ/حذف الاشتراك في جدول push_subscriptions

import { supabase } from '@/lib/supabase'
import { getSource } from '@/lib/analytics'

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || ''

export function isPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    !!VAPID_PUBLIC_KEY
  )
}

// Push API بتطلب المفتاح كـ Uint8Array مش نص عادي، الدالة دي بتحول الصيغة
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const rawData = atob(base64)
  const outputArray = new Uint8Array(rawData.length)
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i)
  }
  return outputArray
}

export async function getExistingSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null
  const registration = await navigator.serviceWorker.getRegistration('/sw.js')
  if (!registration) return null
  return registration.pushManager.getSubscription()
}

// بيسجل الـ service worker، تطلب الإذن، تشترك، وتحفظ الاشتراك في الداتابيز
// — تشتغل لأي زائر حتى لو مش مسجل دخول (userId بقى اختياري)
export async function subscribeToPushNotifications(userId?: string | null): Promise<{ error: string | null }> {
  if (!isPushSupported()) {
    return { error: 'الإشعارات مش مدعومة على المتصفح ده' }
  }

  try {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
      return { error: 'تم رفض إذن الإشعارات' }
    }

    const registration = await navigator.serviceWorker.register('/sw.js')
    await navigator.serviceWorker.ready

    let subscription = await registration.pushManager.getSubscription()
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      })
    }

    const json = subscription.toJSON()
    // ✅ الحفظ بيتم عن طريق دالة آمنة في الداتابيز (save_push_subscription)
    // بتربط الاشتراك بالحساب المسجل دخول تلقائيًا
    const { error } = await supabase.rpc('save_push_subscription', {
      p_endpoint: json.endpoint!,
      p_p256dh: json.keys!.p256dh,
      p_auth: json.keys!.auth,
    })

    if (error) return { error: error.message }
    return { error: null }
  } catch (err: any) {
    return { error: err?.message || 'حصل خطأ غير متوقع' }
  }
}

export async function unsubscribeFromPushNotifications(): Promise<void> {
  const subscription = await getExistingSubscription()
  if (!subscription) return

  await supabase.rpc('delete_push_subscription', { p_endpoint: subscription.endpoint })
  await subscription.unsubscribe()
}

// بتبلّغ الأدمن (بس) إن زائر جديد دخل الموقع، مع اسمه لو كان مسجل دخول.
// مش محتاجة الزائر نفسه يكون مفعّل إشعارات — دي بتتبعت من السيرفر
// لاشتراكات الأدمن هو بس، مش بتاعة الزائر.
export async function notifyAdminOfVisit(visitorName?: string | null, path?: string): Promise<void> {
  try {
    await fetch('/api/push/notify-visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        visitorName: visitorName || null,
        path: path || null,
        source: getSource(),
        referrer: typeof document !== 'undefined' ? document.referrer || null : null,
        sessionId: typeof localStorage !== 'undefined' ? localStorage.getItem('opal_session_id') : null,
      }),
      // ✅ يضمن إن الطلب يكمل ويوصل حتى لو الزائر قفل التاب أو انتقل
      // لصفحة تانية فورًا بعد ما دخل — من غير keepalive المتصفح ممكن
      // يلغي الطلب قبل ما يوصل للسيرفر
      keepalive: true,
    })
  } catch {
    // فشل التبليغ مش لازم يوقف أي حاجة تانية في الموقع
  }
}
