// supabase/functions/notify-new-order/index.ts

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!
const ADMIN_EMAIL = 'zeyadekramy4@gmail.com'

const TELEGRAM_BOT_TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN')!
const TELEGRAM_CHAT_ID = Deno.env.get('TELEGRAM_CHAT_ID')!

serve(async (req) => {
  try {
    const payload = await req.json()
    const order = payload.record

    if (!order) {
      return new Response(JSON.stringify({ error: 'لا توجد بيانات طلب' }), { status: 400 })
    }

    const itemsList = (order.items || [])
      .map((item: any) => `- ${item.title}${item.selectedSize ? ` | المقاس: ${item.selectedSize}` : ''}${item.selectedFrame ? ` | الإطار: ${item.selectedFrame}` : ''} × ${item.quantity} (${item.price} ج.م)`)
      .join('\n')

    const totalFormatted = new Intl.NumberFormat('ar-EG', {
      style: 'currency',
      currency: 'EGP',
      maximumFractionDigits: 0,
    }).format(order.total_amount)

    const addr = order.shipping_address

    const emailHtml = `
      <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; background: #F8F4EA; padding: 24px;">
        <div style="background: #0A1729; padding: 20px; border-radius: 8px 8px 0 0;">
          <h2 style="color: #C9A84C; margin: 0; font-size: 18px;">🎨 طلب جديد في Opal Gallery</h2>
        </div>
        <div style="background: #fff; padding: 20px; border-radius: 0 0 8px 8px; border: 1px solid #E0D5B0;">
          <p style="margin: 0 0 8px;"><strong>العميل:</strong> ${order.customer_name}</p>
          <p style="margin: 0 0 8px;"><strong>البريد:</strong> ${order.customer_email}</p>
          <p style="margin: 0 0 8px;"><strong>طريقة الدفع:</strong> ${order.payment_method}</p>
          <p style="margin: 0 0 4px;"><strong>تفاصيل العنوان:</strong></p>
          <ul style="margin: 0 0 16px; padding-right: 20px; font-size: 14px; line-height: 1.8;">
            <li>الشارع: ${addr?.street || '—'}</li>
            <li>المبنى: ${addr?.buildingNumber || '—'}</li>
            <li>الطابق: ${addr?.floor || '—'}</li>
            <li>أقرب معلم: ${addr?.landmark || '—'}</li>
            <li>المحافظة: ${addr?.governorate || '—'}</li>
            <li>الرمز البريدي: ${addr?.postalCode || '—'}</li>
          </ul>
          <hr style="border: none; border-top: 1px solid #E0D5B0; margin: 16px 0;" />
          <p style="margin: 0 0 8px; font-weight: bold;">المنتجات:</p>
          <pre style="white-space: pre-wrap; font-family: Arial, sans-serif; font-size: 14px; margin: 0 0 16px;">${itemsList}</pre>
          <hr style="border: none; border-top: 1px solid #E0D5B0; margin: 16px 0;" />
          <p style="font-size: 20px; font-weight: bold; color: #C9A84C; margin: 0;">
            الإجمالي: ${totalFormatted}
          </p>
        </div>
      </div>
    `

    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Opal Gallery <onboarding@resend.dev>',
        to: [ADMIN_EMAIL],
        subject: `طلب جديد من ${order.customer_name} — ${totalFormatted}`,
        html: emailHtml,
      }),
    })

    const resendData = await resendResponse.json()
    if (!resendResponse.ok) {
      console.error('Resend error:', resendData)
    }

    try {
      const telegramText = [
        `🎨 طلب جديد في Opal Gallery`,
        ``,
        `👤 العميل: ${order.customer_name}`,
        `📧 البريد: ${order.customer_email}`,
        `💳 الدفع: ${order.payment_method}`,
        ``,
        `📍 تفاصيل العنوان:`,
        `   • الشارع: ${addr?.street || '—'}`,
        `   • المبنى: ${addr?.buildingNumber || '—'}`,
        `   • الطابق: ${addr?.floor || '—'}`,
        `   • أقرب معلم: ${addr?.landmark || '—'}`,
        `   • المحافظة: ${addr?.governorate || '—'}`,
        `   • الرمز البريدي: ${addr?.postalCode || '—'}`,
        ``,
        `🖼️ المنتجات:`,
        itemsList || '—',
        ``,
        `💰 الإجمالي: ${totalFormatted}`,
      ].join('\n')

      const telegramResponse = await fetch(
        `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: TELEGRAM_CHAT_ID,
            text: telegramText,
          }),
        }
      )

      if (!telegramResponse.ok) {
        const telegramError = await telegramResponse.json()
        console.error('Telegram error:', telegramError)
      }
    } catch (telegramCatchError) {
      console.error('Telegram send failed:', telegramCatchError)
    }

    return new Response(
      JSON.stringify({ success: true, emailSent: resendResponse.ok }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Function error:', error)
    return new Response(
      JSON.stringify({ error: 'حدث خطأ غير متوقع', details: String(error) }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
})
