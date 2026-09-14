// app/api/orders/notify-status/route.ts
//
// بينادى من لوحة تحكم الأدمن بعد ما يغيّر حالة أوردر. بيبعت للعميل:
// 1) إشعار Push (لو عنده اشتراك مفعّل)
// 2) إيميل (لو RESEND_API_KEY متظبط)
//
// ✅ محمي: لازم توكن أدمن صحيح، وإلا أي حد يقدر يستخدمه يبعت
// إشعارات/إيميلات وهمية باسم المتجر لأي عميل.

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import webPush from 'web-push'
import { ORDER_STATUS_AR, type OrderStatus } from '@/lib/types'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY
const RESEND_API_KEY = process.env.RESEND_API_KEY
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://opal-gallery19.vercel.app'

const STATUS_MESSAGES: Record<OrderStatus, string> = {
  pending: 'تم استلام طلبك وهنراجعه قريباً',
  processing: 'جاري تجهيز طلبك بعناية',
  shipped: 'طلبك في الطريق إليك الآن',
  delivered: 'تم توصيل طلبك بنجاح، نتمنى إنه يعجبك!',
  cancelled: 'تم إلغاء طلبك. لو ده حصل بالغلط تواصل معانا',
}

function buildEmailHtml(customerName: string, orderId: string | number, status: OrderStatus) {
  const statusLabel = ORDER_STATUS_AR[status]
  const message = STATUS_MESSAGES[status]
  const trackUrl = `${SITE_URL}/track-order?order=${orderId}`

  return `
    <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; background: #F8F4EA; padding: 24px;">
      <div style="background: #0A1729; padding: 20px; border-radius: 8px 8px 0 0;">
        <h2 style="color: #C9A84C; margin: 0; font-size: 18px;">🎨 تحديث على طلبك في Opal Gallery</h2>
      </div>
      <div style="background: #fff; padding: 20px; border-radius: 0 0 8px 8px; border: 1px solid #E0D5B0;">
        <p style="margin: 0 0 12px;">مرحباً ${customerName || 'عميلنا العزيز'}،</p>
        <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.7;">${message}</p>
        <div style="background: #F8F4EA; border-radius: 8px; padding: 14px; margin-bottom: 16px;">
          <p style="margin: 0 0 4px; font-size: 13px; color: #888;">رقم الطلب</p>
          <p style="margin: 0 0 10px; font-weight: bold;">#${orderId}</p>
          <p style="margin: 0 0 4px; font-size: 13px; color: #888;">الحالة الحالية</p>
          <p style="margin: 0; font-weight: bold; color: #C9A84C;">${statusLabel}</p>
        </div>
        <a href="${trackUrl}" style="display: inline-block; background: #0A1729; color: #E8C96A; padding: 10px 20px; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 14px;">
          تتبع طلبك
        </a>
      </div>
    </div>
  `
}

export async function POST(request: NextRequest) {
  try {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
      return NextResponse.json({ error: 'خطأ في إعدادات السيرفر' }, { status: 500 })
    }

    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

    // ================================================================
    // Auth check: admin only
    // ================================================================
    const authHeader = request.headers.get('authorization') || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''
    if (!token) {
      return NextResponse.json({ error: 'غير مصرح لك' }, { status: 401 })
    }

    const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token)
    if (userError || !userData?.user) {
      return NextResponse.json({ error: 'جلسة غير صالحة' }, { status: 401 })
    }

    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('is_admin')
      .eq('id', userData.user.id)
      .single()

    if (!profile?.is_admin) {
      return NextResponse.json({ error: 'هذه العملية متاحة للأدمن فقط' }, { status: 403 })
    }

    // ================================================================
    // Load order fresh from DB (never trust client-sent order details)
    // ================================================================
    const body = await request.json().catch(() => null)
    const orderId = body?.orderId
    if (!orderId) {
      return NextResponse.json({ error: 'orderId مطلوب' }, { status: 400 })
    }

    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('id, user_id, customer_name, customer_email, status')
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      return NextResponse.json({ error: 'الطلب غير موجود' }, { status: 404 })
    }

    const status = order.status as OrderStatus
    const results = { push: 'skipped' as string, email: 'skipped' as string }

    // ================================================================
    // 1) Push notification (only if the customer has an active subscription)
    // ================================================================
    if (VAPID_PUBLIC_KEY && VAPID_PRIVATE_KEY && order.user_id) {
      try {
        const { data: subs } = await supabaseAdmin
          .from('push_subscriptions')
          .select('id, endpoint, p256dh, auth')
          .eq('user_id', order.user_id)

        if (subs && subs.length > 0) {
          webPush.setVapidDetails('mailto:opalgallery19@gmail.com', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)
          const payload = JSON.stringify({
            title: 'تحديث على طلبك 🎨',
            body: `طلب #${order.id}: ${STATUS_MESSAGES[status]}`,
            url: `/track-order?order=${order.id}`,
            icon: '/icon-192.png',
          })

          const expiredIds: string[] = []
          await Promise.all(
            subs.map(async (sub) => {
              try {
                await webPush.sendNotification(
                  { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
                  payload
                )
              } catch (err: any) {
                if (err?.statusCode === 410 || err?.statusCode === 404) expiredIds.push(sub.id)
              }
            })
          )
          if (expiredIds.length > 0) {
            await supabaseAdmin.from('push_subscriptions').delete().in('id', expiredIds)
          }
          results.push = 'sent'
        }
      } catch (err) {
        console.error('Push notification failed:', err)
        results.push = 'failed'
      }
    }

    // ================================================================
    // 2) Email via Resend
    // ================================================================
    if (RESEND_API_KEY && order.customer_email) {
      try {
        const resendResponse = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${RESEND_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: 'Opal Gallery <onboarding@resend.dev>',
            to: [order.customer_email],
            subject: `تحديث على طلبك #${order.id} — ${ORDER_STATUS_AR[status]}`,
            html: buildEmailHtml(order.customer_name, order.id, status),
          }),
        })
        results.email = resendResponse.ok ? 'sent' : 'failed'
        if (!resendResponse.ok) {
          console.error('Resend error:', await resendResponse.json().catch(() => null))
        }
      } catch (err) {
        console.error('Email notification failed:', err)
        results.email = 'failed'
      }
    }

    return NextResponse.json({ success: true, ...results })
  } catch (err) {
    console.error('notify-status error:', err)
    return NextResponse.json({ error: 'حصل خطأ غير متوقع' }, { status: 500 })
  }
}
