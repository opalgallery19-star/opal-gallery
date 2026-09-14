// app/api/push/notify/route.ts
//
// إرسال إشعار Push لكل المستخدمين المشتركين. بينادى من صفحة الأدمن
// بعد إضافة منتج/عرض جديد بنجاح.
//
// محتاج المتغيرات دي في Environment Variables على Vercel:
// - VAPID_PUBLIC_KEY
// - VAPID_PRIVATE_KEY
// - SUPABASE_SERVICE_ROLE_KEY  (موجود في Supabase: Settings → API → service_role)

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import webPush from 'web-push'

export async function POST(request: Request) {
  try {
    const { title, body, url } = await request.json()

    if (!title || !body) {
      return NextResponse.json({ error: 'title و body مطلوبين' }, { status: 400 })
    }

    const vapidPublicKey = process.env.VAPID_PUBLIC_KEY
    const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL

    if (!vapidPublicKey || !vapidPrivateKey || !serviceRoleKey || !supabaseUrl) {
      return NextResponse.json(
        { error: 'إعدادات الإشعارات ناقصة على السيرفر (VAPID أو Supabase keys)' },
        { status: 500 }
      )
    }

    // ✅ لازم service role key هنا عشان نقدر نقرأ كل الاشتراكات
    // (مش بس اشتراك يوزر واحد زي ما الـ RLS العادي بيسمح)
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)

    // ================================================================
    // Auth check: this endpoint broadcasts to EVERY subscribed
    // customer, so only a logged-in admin may call it. Without this,
    // anyone who finds the URL could spam all users.
    // ================================================================
    const authHeader = request.headers.get('authorization') || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''

    if (!token) {
      return NextResponse.json({ error: 'غير مصرح لك بإرسال إشعارات' }, { status: 401 })
    }

    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token)
    if (userError || !userData?.user) {
      return NextResponse.json({ error: 'جلسة غير صالحة' }, { status: 401 })
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('is_admin')
      .eq('id', userData.user.id)
      .single()

    if (profileError || !profile?.is_admin) {
      return NextResponse.json({ error: 'هذه العملية متاحة للأدمن فقط' }, { status: 403 })
    }

    webPush.setVapidDetails('mailto:opalgallery19@gmail.com', vapidPublicKey, vapidPrivateKey)

    const { data: subscriptions, error } = await supabaseAdmin
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!subscriptions || subscriptions.length === 0) {
      return NextResponse.json({ sent: 0, message: 'لا يوجد مشتركين حاليًا' })
    }

    const payload = JSON.stringify({
      title,
      body,
      url: url || '/',
      icon: '/icon-192.png',
    })

    let sent = 0
    const expiredIds: string[] = []

    await Promise.all(
      subscriptions.map(async (sub) => {
        try {
          await webPush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.p256dh, auth: sub.auth },
            },
            payload
          )
          sent++
        } catch (err: any) {
          // 410/404 معناها الاشتراك ده مش موجود/شغال في المتصفح بتاع اليوزر
          // خالص دلوقتي (مسح الموقع، تسجيل خروج من المتصفح، إلخ) — بنشيله بهدوء
          if (err?.statusCode === 410 || err?.statusCode === 404) {
            expiredIds.push(sub.id)
          }
        }
      })
    )

    if (expiredIds.length > 0) {
      await supabaseAdmin.from('push_subscriptions').delete().in('id', expiredIds)
    }

    return NextResponse.json({ sent, total: subscriptions.length })
  } catch (err: any) {
    return NextResponse.json({ error: err?.message || 'حصل خطأ غير متوقع' }, { status: 500 })
  }
}
