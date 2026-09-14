// app/api/orders/track/route.ts
//
// تتبع الطلب للعميل (زائر أو مسجل دخول) — من غير ما نحتاج نضيف
// RLS policy جديدة تسمح بقراءة عامة لجدول orders. بنستخدم service
// role key هنا على السيرفر بس، وبنتحقق يدوياً إن الإيميل المُدخل
// مطابق لإيميل صاحب الطلب قبل ما نرجّع أي بيانات — يعني محدش يقدر
// يشوف تفاصيل طلب مش بتاعه حتى لو خمّن رقم الأوردر.

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { ORDER_STATUS_AR, type OrderStatus } from '@/lib/types'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

// ✅ الخطوات اللي بتتعرض للعميل بترتيبها الطبيعي (الإلغاء حالة منفصلة)
const STATUS_STEPS: { status: OrderStatus; description: string }[] = [
  { status: 'pending', description: 'تم استلام طلبك وهنراجعه دلوقتي' },
  { status: 'processing', description: 'جاري تجهيز لوحتك بعناية' },
  { status: 'shipped', description: 'الشحنة في الطريق إليك' },
  { status: 'delivered', description: 'تم توصيل طلبك بنجاح' },
]

function buildTimeline(currentStatus: OrderStatus) {
  if (currentStatus === 'cancelled') {
    return [
      { status: 'cancelled' as const, label: ORDER_STATUS_AR.cancelled, description: 'تم إلغاء هذا الطلب', completed: true, current: true },
    ]
  }

  const currentIndex = STATUS_STEPS.findIndex((s) => s.status === currentStatus)
  return STATUS_STEPS.map((step, i) => ({
    status: step.status,
    label: ORDER_STATUS_AR[step.status],
    description: step.description,
    completed: currentIndex >= 0 && i <= currentIndex,
    current: i === currentIndex,
  }))
}

export async function POST(request: NextRequest) {
  try {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
      return NextResponse.json({ error: 'خطأ في إعدادات السيرفر' }, { status: 500 })
    }

    const body = await request.json().catch(() => null)
    const orderId = body?.orderId
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''

    if (!orderId || !email) {
      return NextResponse.json({ error: 'برجاء إدخال رقم الطلب والبريد الإلكتروني' }, { status: 400 })
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

    const { data: order, error } = await supabase
      .from('orders')
      .select('id, status, created_at, total_amount, items, customer_name, customer_email')
      .eq('id', orderId)
      .single()

    if (error || !order) {
      return NextResponse.json({ error: 'لم يتم العثور على طلب بهذا الرقم' }, { status: 404 })
    }

    if ((order.customer_email || '').trim().toLowerCase() !== email) {
      // ✅ نفس رسالة "مش موجود" عمداً — عشان محدش يقدر يتأكد إن رقم
      // الطلب ده موجود فعلاً بمجرد ما يجرب إيميلات عشوائية
      return NextResponse.json({ error: 'لم يتم العثور على طلب بهذا الرقم' }, { status: 404 })
    }

    // ✅ إضافة courier info لو الأدمن ضاف بيانات شحن مفصّلة (اختياري)
    const { data: trackingRow } = await supabase
      .from('order_tracking')
      .select('courier_name, tracking_number, courier_phone, estimated_delivery')
      .eq('order_id', order.id)
      .maybeSingle()

    return NextResponse.json({
      orderId: order.id,
      status: order.status,
      createdAt: order.created_at,
      totalAmount: order.total_amount,
      itemsCount: Array.isArray(order.items) ? order.items.length : 0,
      customerName: order.customer_name,
      timeline: buildTimeline(order.status),
      courier: trackingRow
        ? {
            name: trackingRow.courier_name || null,
            trackingNumber: trackingRow.tracking_number || null,
            phone: trackingRow.courier_phone || null,
            estimatedDelivery: trackingRow.estimated_delivery || null,
          }
        : null,
    })
  } catch (err) {
    console.error('Order tracking error:', err)
    return NextResponse.json({ error: 'حصل خطأ غير متوقع' }, { status: 500 })
  }
}
