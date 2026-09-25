import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export type PaymentMethod = 'cod' | 'mobile_wallet' | 'instapay'

// ✅ شكل العنوان المفصّل الجديد (بدل النص الواحد القديم)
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
  amount: number
  currency: string
  orderId?: string

  items?: Array<{
    productId: string
    title: string
    price: number
    quantity: number
    image?: string
  }>

  cardDetails?: {
    number: string
    holderName: string
    expiryMonth: string
    expiryYear: string
    cvv: string
  }

  mobileWallet?: {
    provider: 'vodafone_cash' | 'etisalat_cash' | 'orange_cash'
    phoneNumber: string
  }

  // ✅ بيانات إنستاباي (اختيارية) — لو حبيت تبعت رقم/يوزر العميل مستقبلاً
  instapay?: {
    accountIdentifier?: string
  }

  customer: {
    id: string
    name: string
    email: string
    phone: string
  }

  shipping: {
    // ✅ بقى object تفصيلي بدل string
    address: DetailedAddress
    city: string
    country: string
    postalCode: string
  }

  // ✅ لو العميل طبّق كوبون خصم، بنبعت الـ id بتاعه هنا عشان السيرفر
  // يقدر يزوّد used_count بشكل ذرّي (atomic) بعد نجاح الدفع مباشرة،
  // بدل ما يتحصل من المتصفح بقراءة-ثم-كتابة (كان بيسمح باستخدام
  // الكوبون أكتر من عدد المرات المسموح لو اتنين استخدموه في نفس اللحظة).
  promoCode?: {
    id: string
    userId: string
  }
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
}

// ================================================================
// Validation Helpers
// ================================================================

function isValidCardNumber(cardNumber: string): boolean {
  const digits = cardNumber.replace(/\D/g, '')
  if (digits.length < 13 || digits.length > 19) return false

  let sum = 0
  let isEven = false

  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10)
    if (isEven) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
    isEven = !isEven
  }

  return sum % 10 === 0
}

function isValidExpiry(month: string, year: string): boolean {
  const now = new Date()
  const currentYear = now.getFullYear() % 100
  const currentMonth = now.getMonth() + 1

  const expMonth = parseInt(month, 10)
  const expYear = parseInt(year, 10)

  if (expMonth < 1 || expMonth > 12) return false
  if (expYear < currentYear) return false
  if (expYear === currentYear && expMonth < currentMonth) return false

  return true
}

function isValidEgyptianPhone(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '')
  return /^01[0125]\d{8}$/.test(cleaned)
}

// ================================================================
// Supabase credentials — loaded from environment variables only.
// NEVER hardcode the service role key in source code: it bypasses
// Row Level Security entirely and grants full database access to
// anyone who can read this file (e.g. on a public GitHub repo).
// ================================================================
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

// ================================================================
// Main POST Handler
// ================================================================
export async function POST(request: NextRequest) {
  try {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
      console.error(
        '❌ Missing Supabase env vars: set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (server-side only, never NEXT_PUBLIC_) in your .env.local / hosting provider.'
      )
      return NextResponse.json<PaymentResponse>(
        {
          success: false,
          status: 'error',
          message: 'Server misconfiguration: missing Supabase credentials',
          messageAr: 'خطأ في إعدادات السيرفر، برجاء التواصل مع الدعم الفني',
        },
        { status: 500 }
      )
    }

    const body: PaymentRequest = await request.json()

    // Service-role client: only ever created here, on the server,
    // from a private env var. Never expose SUPABASE_SERVICE_ROLE_KEY
    // with a NEXT_PUBLIC_ prefix or send it to the client.
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY)

    // ================================================================
    // STEP 1: Request Validation
    // ================================================================
    if (!body.method || !body.amount || body.amount <= 0) {
      return NextResponse.json<PaymentResponse>(
        {
          success: false,
          status: 'error',
          message: 'Invalid payment request',
          messageAr: 'طلب دفع غير صالح',
        },
        { status: 400 }
      )
    }

    // ✅ التحقق من حقول العنوان المفصّلة — كل حقل إجباري
    const addr = body.shipping?.address
    if (
      !addr ||
      !addr.street?.trim() ||
      !addr.buildingNumber?.trim() ||
      !addr.floor?.trim() ||
      !addr.landmark?.trim()
    ) {
      return NextResponse.json<PaymentResponse>(
        {
          success: false,
          status: 'error',
          message: 'Missing required address fields',
          messageAr: 'يرجى استكمال جميع تفاصيل العنوان (الشارع، المبنى، الطابق، أقرب معلم)',
        },
        { status: 400 }
      )
    }

    // ================================================================
    // STEP 2: Payment Method Specific Validation
    // ================================================================

    if (body.method === ('card' as PaymentMethod) && body.cardDetails) {
      const { number, expiryMonth, expiryYear, cvv, holderName } = body.cardDetails

      if (!isValidCardNumber(number)) {
        return NextResponse.json<PaymentResponse>({
          success: false,
          status: 'invalid_card',
          message: 'Invalid card number',
          messageAr: 'رقم البطاقة غير صحيح',
        })
      }

      if (!isValidExpiry(expiryMonth, expiryYear)) {
        return NextResponse.json<PaymentResponse>({
          success: false,
          status: 'expired_card',
          message: 'Card has expired or invalid expiry date',
          messageAr: 'البطاقة منتهية الصلاحية أو تاريخ غير صحيح',
        })
      }

      if (!cvv || cvv.length < 3 || cvv.length > 4) {
        return NextResponse.json<PaymentResponse>({
          success: false,
          status: 'invalid_card',
          message: 'Invalid CVV',
          messageAr: 'رمز CVV غير صحيح',
        })
      }

      if (!holderName || holderName.trim().length < 2) {
        return NextResponse.json<PaymentResponse>({
          success: false,
          status: 'invalid_card',
          message: 'Invalid cardholder name',
          messageAr: 'اسم حامل البطاقة غير صحيح',
        })
      }
    }

    if (body.method === 'mobile_wallet' && body.mobileWallet) {
      if (!isValidEgyptianPhone(body.mobileWallet.phoneNumber)) {
        return NextResponse.json<PaymentResponse>({
          success: false,
          status: 'error',
          message: 'Invalid mobile number',
          messageAr: 'رقم الهاتف غير صحيح',
        })
      }
    }

    // ✅ إنستاباي: مفيش تحقق إضافي مطلوب حالياً (التأكيد بيتم يدوياً عبر واتساب)
    // ممكن تضيف هنا تحقق مستقبلي لو حبيت تربط API إنستاباي فعلي

    // ================================================================
    // STEP 3: Simulate payment processing delay
    // ================================================================
    await new Promise((resolve) => setTimeout(resolve, 1500))

    // ================================================================
    // STEP 4: Mock Payment Response Logic (test card patterns)
    // ================================================================
    if (body.method === ('card' as PaymentMethod) && body.cardDetails) {
      const cardNumber = body.cardDetails.number.replace(/\D/g, '')

      if (cardNumber.endsWith('0000')) {
        return NextResponse.json<PaymentResponse>({
          success: false,
          status: 'insufficient_funds',
          message: 'Insufficient funds',
          messageAr: 'عذراً، الرصيد غير كافٍ لإتمام العملية',
        })
      }

      if (cardNumber.endsWith('1111')) {
        return NextResponse.json<PaymentResponse>({
          success: false,
          status: 'declined',
          message: 'Card declined by issuer',
          messageAr: 'تم رفض البطاقة من قبل البنك المصدر',
        })
      }
    }

    // ================================================================
    // STEP 5: Generate Transaction ID (moved up so we can log promo use)
    // ================================================================
    const transactionId = `TXN-${Date.now()}-${Math.random()
      .toString(36)
      .substr(2, 9)
      .toUpperCase()}`

    // ================================================================
    // STEP 6: Atomic promo code redemption (race-condition safe) ✅
    // ================================================================
    // زيادة عداد استخدام الكوبون كانت بتحصل من المتصفح بقراءة القيمة
    // الحالية ثم كتابة "القيمة + 1" — لو اتنين استخدموا نفس الكوبون
    // المحدود في نفس اللحظة، الاتنين ينجحوا ويتجاوز الكوبون حده
    // الأقصى. دلوقتي التحقق والزيادة بيحصلوا في جملة UPDATE واحدة
    // ذرّية داخل الداتابيز، وقبل خصم المخزون أو تسجيل الطلب، عشان
    // لو الكوبون فعلاً خلص (نادر جدًا لكن ممكن) نرفض الطلب من غير ما
    // نكون خصمنا مخزون أو سجّلنا حاجة نحتاج نرجع فيها.
    if (body.promoCode?.id) {
      const { error: promoError } = await supabase.rpc('redeem_promo_code', {
        p_promo_id: body.promoCode.id,
      })

      if (promoError) {
        console.error('❌ Promo code redemption failed:', promoError)
        return NextResponse.json<PaymentResponse>({
          success: false,
          status: 'declined',
          message: 'This promo code is no longer available',
          messageAr: 'عذراً، هذا الكوبون لم يعد متاحًا (وصل للحد الأقصى لعدد مرات الاستخدام أو انتهت صلاحيته)',
        })
      }

      // لوج استخدام الكوبون — مش جزء من الشرط الحرج (الحد الأقصى)
      // فمش لازم يكون ذرّي مع الخطوة اللي فوق؛ فشل هنا (نادر) بيتسجل
      // بس مش بيوقف الطلب.
      const { error: promoLogError } = await supabase.from('promo_code_uses').insert({
        promo_code_id: body.promoCode.id,
        user_id: body.promoCode.userId,
        order_id: transactionId,
      })
      if (promoLogError) {
        console.error('⚠️ Failed to log promo_code_uses (non-blocking):', promoLogError)
      }
    }

    // ================================================================
    // STEP 7: Atomic stock decrement (race-condition safe) ✅
    // ================================================================
    // ده بيستبدل الطريقة القديمة اللي كانت بتحصل من المتصفح على خطوتين
    // منفصلتين (قراءة الكمية ثم تحديثها)، وكانت ممكن تسمح لعميلين
    // يشتروا نفس آخر قطعة في نفس اللحظة. دلوقتي التحديث بيحصل جوه
    // الداتابيز نفسها في transaction واحدة ذرّية عبر RPC، قبل حتى ما
    // نسجّل الطلب، فلو المخزون مش كافي مش هنسجل طلب أصلاً.
    if (body.items && body.items.length > 0) {
      const { error: stockError } = await supabase.rpc('decrement_stock_for_order', {
        items: body.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      })

      if (stockError) {
        console.error('❌ Stock decrement failed:', stockError)
        return NextResponse.json<PaymentResponse>({
          success: false,
          status: 'declined',
          message: 'One or more items are out of stock',
          messageAr: 'عذراً، أحد المنتجات في طلبك لم يعد متوفرًا بالكمية المطلوبة',
        })
      }
    }

    const orderStatus = body.method === 'cod' ? 'pending' : 'approved'

    // ================================================================
    // STEP 8: Save Order to Supabase ✅
    // ================================================================
    // ✅ shipping_address دلوقتي بيتخزن كـ jsonb كامل بدل نص واحد
    const { error: dbError } = await supabase.from('orders').insert({
      status: orderStatus,
      transaction_id: transactionId,
      payment_method: body.method,
      total_amount: body.amount,
      items: body.items ?? [],
      shipping_address: {
        street: body.shipping.address.street,
        buildingNumber: body.shipping.address.buildingNumber,
        floor: body.shipping.address.floor,
        landmark: body.shipping.address.landmark,
        governorate: body.shipping.city,
        country: body.shipping.country,
        postalCode: body.shipping.postalCode,
        fullAddressText: body.shipping.address.fullAddressText ?? '',
      },
      customer_name: body.customer.name,
      customer_email: body.customer.email,
      user_id: body.customer.id,
      payment_proof: null,
    })

    if (dbError) {
      console.error('❌ Supabase insert error:', dbError)
    } else {
      console.log('✅ Order saved to Supabase | Transaction:', transactionId)
    }

    // ================================================================
    // STEP 9: Return Success Response
    // ================================================================
    if (body.method === 'cod') {
      return NextResponse.json<PaymentResponse>({
        success: true,
        transactionId,
        status: 'pending',
        message: 'Order confirmed. Payment will be collected on delivery.',
        messageAr: 'تم تأكيد الطلب. سيتم تحصيل المبلغ عند الاستلام.',
      })
    }

    return NextResponse.json<PaymentResponse>({
      success: true,
      transactionId,
      status: 'approved',
      message: 'Payment successful',
      messageAr: 'تمت عملية الدفع بنجاح',
    })

  } catch (error) {
    console.error('Payment processing error:', error)
    return NextResponse.json<PaymentResponse>(
      {
        success: false,
        status: 'error',
        message: 'An unexpected error occurred',
        messageAr: 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.',
      },
      { status: 500 }
    )
  }
}
