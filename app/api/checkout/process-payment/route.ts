// app/api/checkout/process-payment/route.ts
//
// إنشاء الطلب بشكل آمن:
//  - لازم العميل يكون مسجّل دخول (Bearer token بيتتحقق منه على السيرفر).
//  - الأسعار والشحن والخصم والمخزون كلها بتتحسب جوه الداتابيز (دالة place_order)،
//    وأي رقم جاي من المتصفح بيتعامل معاه كـ "الإجمالي اللي العميل شافه" للمقارنة بس.
//  - الطلب والمخزون والكوبون في transaction واحدة: يا كله يتسجل يا ولا حاجة.
//  - كل الطلبات بتتسجل pending. تأكيد الدفع (محفظة / إنستاباي) بيتم يدوي من الأدمن.

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { randomBytes } from 'crypto'

export type PaymentMethod = 'cod' | 'mobile_wallet' | 'instapay'

export interface DetailedAddress {
  street: string
  buildingNumber: string
  floor: string
  landmark: string
  governorate: string
  country: string
  postalCode: string
  fullAddressText?: string
}

export interface PaymentRequest {
  method: PaymentMethod
  // الإجمالي اللي ظهر للعميل — بيتقارن بالحساب الحقيقي ومش بيتصدّق
  amount: number
  currency?: string
  items?: Array<{
    productId: string
    quantity: number
    // المقاس والإطار المختارين (السيرفر بيجيب أسعارهم من الداتابيز)
    sizeId?: string | null
    frameId?: string | null
    // حقول قديمة بيبعتها الـ checkout — السيرفر بيتجاهلها ويستخدم بيانات الداتابيز
    title?: string
    price?: number
    image?: string
  }>
  customer: {
    // id و email بيتتجاهلوا، بنستخدم بيانات الجلسة الحقيقية
    id?: string
    email?: string
    name: string
    phone: string
  }
  shipping: {
    address: DetailedAddress
    city: string
    country: string
    postalCode: string
  }
  promoCode?: { id: string; userId?: string }
}

export interface PaymentResponse {
  success: boolean
  transactionId?: string
  status:
    | 'approved'
    | 'declined'
    | 'insufficient_funds'
    | 'invalid_card'
    | 'expired_card'
    | 'pending'
    | 'error'
  message: string
  messageAr: string
  // الأرقام النهائية المحسوبة على السيرفر
  order?: {
    id: string
    subtotal: number
    shippingCost: number
    discount: number
    walletFee: number
    total: number
  }
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

const ALLOWED_METHODS: PaymentMethod[] = ['cod', 'mobile_wallet', 'instapay']

function fail(status: PaymentResponse['status'], message: string, messageAr: string, httpStatus = 400) {
  return NextResponse.json<PaymentResponse>({ success: false, status, message, messageAr }, { status: httpStatus })
}

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

// 010 / 011 / 012 / 015 — بيقبل +20 و 0020 كمان
function normalizeEgyptianMobile(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  let d = raw.replace(/\D/g, '')
  if (d.startsWith('0020')) d = '0' + d.slice(4)
  else if (d.startsWith('20') && d.length === 12) d = '0' + d.slice(2)
  return /^01[0125]\d{8}$/.test(d) ? d : null
}

export async function POST(request: NextRequest) {
  try {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
      console.error('❌ Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
      return fail('error', 'Server misconfiguration', 'خطأ في إعدادات السيرفر، برجاء التواصل مع الدعم الفني', 500)
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

    // ---------- 1) هوية العميل من الـ token ----------
    const authHeader = request.headers.get('authorization') || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''
    if (!token) return fail('error', 'Unauthorized', 'سجّل دخولك الأول عشان تكمل الطلب', 401)

    const { data: userData, error: userError } = await supabase.auth.getUser(token)
    if (userError || !userData?.user) {
      return fail('error', 'Invalid session', 'الجلسة انتهت، سجّل دخولك تاني', 401)
    }
    const authUser = userData.user
    if (!authUser.email) return fail('error', 'No email on account', 'الحساب مفيهوش بريد إلكتروني صالح', 400)

    // ---------- 2) قراءة وتنظيف المدخلات ----------
    const body: PaymentRequest | null = await request.json().catch(() => null)
    if (!body) return fail('error', 'Invalid body', 'طلب غير صالح')

    if (!ALLOWED_METHODS.includes(body.method)) {
      return fail('error', 'Unsupported payment method', 'طريقة الدفع دي غير متاحة')
    }

    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
      return fail('error', 'Invalid items', 'السلة فاضية أو غير صالحة')
    }
    const items = body.items.map((i) => ({
      productId: clean(i?.productId, 64),
      quantity: Number(i?.quantity),
      sizeId: clean(i?.sizeId, 64) || null,
      frameId: clean(i?.frameId, 64) || null,
    }))
    if (items.some((i) => !i.productId || !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 99)) {
      return fail('error', 'Invalid items', 'السلة فيها عنصر أو كمية غير صالحة')
    }

    const name = clean(body.customer?.name, 100)
    if (name.length < 3) return fail('error', 'Invalid name', 'يرجى إدخال الاسم بالكامل')

    const phone = normalizeEgyptianMobile(body.customer?.phone)
    if (!phone) return fail('error', 'Invalid phone', 'رقم الموبايل غير صحيح (لازم يبدأ بـ 010 أو 011 أو 012 أو 015)')

    const addr = body.shipping?.address
    const street = clean(addr?.street, 300)
    const buildingNumber = clean(addr?.buildingNumber, 100)
    const floor = clean(addr?.floor, 50)
    const landmark = clean(addr?.landmark, 200)
    const governorate = clean(body.shipping?.city, 100)
    if (!street || !buildingNumber || !floor || !landmark || !governorate) {
      return fail('error', 'Missing address fields', 'يرجى استكمال جميع تفاصيل العنوان (الشارع، المبنى، الطابق، أقرب معلم، المحافظة)')
    }

    // رقم الهاتف بيتخزن جوه shipping_address عشان لوحة الأدمن بتقراه من هناك (d.phone)
    const shippingAddress = {
      street,
      buildingNumber,
      floor,
      landmark,
      governorate,
      country: clean(body.shipping?.country, 50) || 'مصر',
      postalCode: clean(body.shipping?.postalCode, 20),
      phone,
      fullAddressText: [
        `شارع ${street}`,
        `مبنى ${buildingNumber}`,
        `الطابق ${floor}`,
        `أقرب معلم: ${landmark}`,
      ].join('، '),
    }

    const expectedTotal = Number.isFinite(Number(body.amount)) ? Number(body.amount) : null
    const promoId = clean(body.promoCode?.id, 64) || null
    const transactionId = `TXN-${Date.now()}-${randomBytes(5).toString('hex').toUpperCase()}`

    // ---------- 3) إنشاء الطلب بشكل ذرّي ----------
    const { data, error } = await supabase.rpc('place_order', {
      p_user_id: authUser.id,
      p_customer_name: name,
      p_customer_email: authUser.email.toLowerCase(),
      p_payment_method: body.method,
      p_transaction_id: transactionId,
      p_items: items,
      p_shipping: shippingAddress,
      p_promo_id: promoId,
      p_expected_total: expectedTotal,
    })

    if (error) {
      const msg = error.message || ''
      console.warn('⚠️ place_order rejected:', msg)

      if (msg.includes('INSUFFICIENT_STOCK') || msg.includes('PRODUCT_NOT_FOUND')) {
        return fail('declined', 'Out of stock', 'عذراً، أحد المنتجات في طلبك لم يعد متوفرًا بالكمية المطلوبة', 409)
      }
      if (msg.includes('PROMO_UNAVAILABLE')) {
        return fail('declined', 'Promo unavailable', 'عذراً، هذا الكوبون لم يعد متاحًا (انتهت صلاحيته أو وصل للحد الأقصى)', 409)
      }
      if (msg.includes('PROMO_MIN_ORDER')) {
        return fail('declined', 'Promo minimum not met', 'قيمة الطلب أقل من الحد الأدنى لاستخدام الكوبون', 409)
      }
      if (msg.includes('SHIPPING_UNAVAILABLE')) {
        return fail('error', 'Shipping unavailable', 'الشحن غير متاح لهذه المحافظة حالياً')
      }
      if (msg.includes('PRICE_MISMATCH')) {
        return fail('error', 'Price changed', 'الأسعار أو رسوم الشحن اتغيرت. حدّث الصفحة وراجع الإجمالي قبل ما تأكد الطلب', 409)
      }
      if (msg.includes('OPTION_UNAVAILABLE')) {
        return fail('error', 'Option unavailable', 'المقاس أو الإطار اللي اخترته لأحد المنتجات لم يعد متاحاً. احذف المنتج من السلة وأضفه من جديد.', 409)
      }
      if (msg.includes('INVALID_ITEMS') || msg.includes('INVALID_PAYMENT_METHOD')) {
        return fail('error', 'Invalid order', 'بيانات الطلب غير صالحة')
      }

      // أي خطأ تاني (مثلاً الفانكشن مش موجودة أو عمود ناقص) = مشكلة تقنية، مش مخزون
      console.error('❌ place_order failed:', error)
      return fail('error', 'Order failed', 'حدث خطأ أثناء تسجيل الطلب. لم يتم خصم أي مبلغ، حاول مرة أخرى.', 500)
    }

    const result = data as {
      order_id: string
      subtotal: number
      shipping_cost: number
      discount: number
      wallet_fee: number
      total: number
    }

    console.log('✅ Order placed | Transaction:', transactionId)

    return NextResponse.json<PaymentResponse>({
      success: true,
      transactionId,
      status: 'pending',
      message: 'Order received',
      messageAr:
        body.method === 'cod'
          ? 'تم تأكيد الطلب. سيتم تحصيل المبلغ عند الاستلام.'
          : 'تم استلام طلبك. هنراجع تحويلك ونأكد الطلب قريباً.',
      order: {
        id: result.order_id,
        subtotal: Number(result.subtotal),
        shippingCost: Number(result.shipping_cost),
        discount: Number(result.discount),
        walletFee: Number(result.wallet_fee),
        total: Number(result.total),
      },
    })
  } catch (error) {
    console.error('Order processing error:', error)
    return fail('error', 'Unexpected error', 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.', 500)
  }
}
