// app/api/push/notify-visit/route.ts
//
// بيبعت إشعار Push للأدمن بس (مش لكل اليوزرز) لما أي زائر يدخل الموقع.
// مختلف عن /api/push/notify اللي بتبرودكاست لكل المشتركين — هنا بنستهدف
// اشتراكات الأدمن فقط (profiles.is_admin = true)، فمن الآمن إننا نسيبه
// عام (من غير Bearer token) لأنه مش بيبعت لأي حد غير الأدمن ولا بيرجّع
// أي بيانات حساسة.
//
// محتاج نفس الـ Environment Variables بتاعة /api/push/notify:
// VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, SUPABASE_SERVICE_ROLE_KEY

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import webPush from 'web-push'

// ✅ حماية بسيطة من التكرار السريع (مثلاً React بينفّذ الصفحة مرتين في
// وضع التطوير، أو زائر بيعمل refresh سريع جدًا) — فترة قصيرة جدًا بس،
// عشان ميبقاش فيه فرصة إن زوار مختلفين على نفس الشبكة (نفس الـ IP، وده
// شائع جدًا مع شبكات الموبايل في مصر) يتبلعوا من بعض
const RATE_LIMIT_MS = 3_000
const lastSeenByIp = new Map<string, number>()

export async function POST(request: Request) {
  try {
    const { visitorName, path, referrer, sessionId, source: clientSource } = await request.json()

    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip') ||
      'unknown'

    const now = Date.now()
    const last = lastSeenByIp.get(ip) ?? 0
    if (now - last < RATE_LIMIT_MS) {
      return NextResponse.json({ skipped: true })
    }
    lastSeenByIp.set(ip, now)

    const vapidPublicKey = process.env.VAPID_PUBLIC_KEY
    const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL

    if (!vapidPublicKey || !vapidPrivateKey || !serviceRoleKey || !supabaseUrl) {
      // ما نفشلش الطلب في وش الزائر، بس نسجل تحذير على السيرفر
      console.error('notify-visit: إعدادات push ناقصة على السيرفر')
      return NextResponse.json({ sent: 0 })
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)

    // ✅ هات كل الأدمنز (ممكن يبقى فيه أكتر من واحد مستقبلاً)
    const { data: admins, error: adminsError } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('is_admin', true)

    if (adminsError || !admins || admins.length === 0) {
      return NextResponse.json({ sent: 0 })
    }

    const adminIds = admins.map((a) => a.id)

    const { data: subscriptions, error: subsError } = await supabaseAdmin
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .in('user_id', adminIds)

    if (subsError || !subscriptions || subscriptions.length === 0) {
      return NextResponse.json({ sent: 0 })
    }

    webPush.setVapidDetails('mailto:opalgallery19@gmail.com', vapidPublicKey, vapidPrivateKey)

    const title = 'زائر جديد على الموقع 👀'

    // المكان التقريبي (Vercel بيضيف الـ headers دي لوحده)
    const countryCode = request.headers.get('x-vercel-ip-country')
    const cityRaw = request.headers.get('x-vercel-ip-city')
    let city: string | null = null
    try { city = cityRaw ? decodeURIComponent(cityRaw) : null } catch { city = cityRaw }
    let country: string | null = null
    try {
      country = countryCode ? new Intl.DisplayNames(['ar'], { type: 'region' }).of(countryCode) ?? null : null
    } catch { country = countryCode }
    const place = [city, country].filter(Boolean).join('، ') || 'مكان غير معروف'

    // الجهاز
    const ua = request.headers.get('user-agent') || ''
    const device = /iPhone|iPad/i.test(ua) ? 'آيفون'
      : /Android/i.test(ua) ? 'أندرويد'
      : /Windows|Macintosh|Linux/i.test(ua) ? 'كمبيوتر' : 'جهاز'

    // مصدر الزيارة
    let source =
      typeof clientSource === 'string' && clientSource ? clientSource.slice(0, 40) : 'دخول مباشر'
    if (!clientSource && referrer) {
      if (/instagram/i.test(referrer)) source = 'Instagram'
      else if (/facebook|fb\./i.test(referrer)) source = 'Facebook'
      else if (/google/i.test(referrer)) source = 'Google'
      else if (/tiktok/i.test(referrer)) source = 'TikTok'
      else { try { source = new URL(referrer).hostname } catch { /* ignore */ } }
    }

    const who = visitorName
      ? visitorName
      : `زائر #${String(sessionId || '').slice(0, 4).toUpperCase() || '----'}`
    const body = `${who} من ${place} • ${device} • ${source}`

    const payload = JSON.stringify({
      title,
      body,
      url: path || '/',
      icon: '/icon-192.png',
    })

    let sent = 0
    const expiredIds: string[] = []

    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          await webPush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            payload
          )
          sent++
        } catch (err: any) {
          if (err?.statusCode === 410 || err?.statusCode === 404) {
            expiredIds.push(sub.id)
          }
        }
      })
    )

    if (expiredIds.length > 0) {
      await supabaseAdmin.from('push_subscriptions').delete().in('id', expiredIds)
    }

    return NextResponse.json({ sent })
  } catch (err: any) {
    console.error('notify-visit error:', err?.message)
    return NextResponse.json({ sent: 0 })
  }
}
