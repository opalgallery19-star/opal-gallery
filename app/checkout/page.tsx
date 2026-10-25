'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { useAuthStore, useCartStore } from '@/lib/store'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Badge } from '@/components/ui/badge'
import { supabase } from '@/lib/supabase'
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  ShoppingCart, ArrowRight, ArrowLeft, CreditCard, Truck, CheckCircle2,
  Package, Loader2, PartyPopper, Smartphone, Banknote, Shield, XCircle,
  Receipt, Copy, Check, Tag, X, MapPin, Building2, Layers, Landmark,
} from 'lucide-react'
import { toast } from 'sonner'
import confetti from 'canvas-confetti'
import type { PaymentRequest, PaymentResponse, PaymentMethod } from '@/app/api/checkout/process-payment/route'

type CheckoutStep = 'shipping' | 'payment' | 'confirmation'

type PromoCodeResult = {
  id: string
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  min_order_amount: number
  max_uses: number | null
  used_count: number
  expires_at: string | null
  is_active: boolean
}

// ✅ نوع سعر الشحن
type ShippingRate = {
  id: string
  governorate: string
  price: number
  is_active: boolean
}

// ✅ بيانات الشحن المفصّلة (العنوان مقسّم لحقول مستقلة)
type DetailedShippingData = {
  fullName: string
  phone: string
  street: string          // اسم الشارع
  buildingNumber: string  // اسم/رقم المبنى
  floor: string           // الطابق
  landmark: string        // أقرب معلم
  city: string
  country: string
  postalCode: string
}

// ✅ رقم الواتساب الموحّد للتواصل وتأكيد الطلبات
const WHATSAPP_PHONE = '201027482706'

export default function CheckoutPage() {
  const router = useRouter()
  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore()
  const { items, getTotal, clearCart } = useCartStore()

  const [currentStep, setCurrentStep] = useState<CheckoutStep>('shipping')
  const [isProcessing, setIsProcessing] = useState(false)
  const [orderComplete, setOrderComplete] = useState(false)
  const [orderId, setOrderId] = useState<string | null>(null)
  const [transactionId, setTransactionId] = useState<string | null>(null)
  const [copiedTxn, setCopiedTxn] = useState(false)
  const [finalTotal, setFinalTotal] = useState<number>(0)
  const [finalShippingCost, setFinalShippingCost] = useState<number>(0)

  const isPlacingOrderRef = useRef(false)

  const [paymentError, setPaymentError] = useState<{
    type: 'insufficient_funds' | 'invalid_card' | 'expired_card' | 'declined' | 'error' | null
    message: string
  } | null>(null)

  // ✅ العنوان دلوقتي مقسّم لحقول مستقلة
  const [shippingData, setShippingData] = useState<DetailedShippingData>({
    fullName: '',
    phone: '',
    street: '',
    buildingNumber: '',
    floor: '',
    landmark: '',
    city: '',
    country: 'مصر',
    postalCode: '',
  })

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod')

  // ✅ أسعار الشحن من Supabase
  const [shippingRates, setShippingRates] = useState<ShippingRate[]>([])
  const [shippingCost, setShippingCost] = useState<number | null>(null)
  const [shippingLoading, setShippingLoading] = useState(false)

  // كوبون الخصم
  const [promoInput, setPromoInput] = useState('')
  const [promoLoading, setPromoLoading] = useState(false)
  const [appliedPromo, setAppliedPromo] = useState<PromoCodeResult | null>(null)
  const [promoError, setPromoError] = useState<string | null>(null)

  // ── حساب الأسعار ──────────────────────────────────────────────
  const subtotal = getTotal()

  const walletFee = paymentMethod === 'mobile_wallet'
    ? Math.ceil(subtotal / 1000) * 10
    : 0

  const discountAmount = appliedPromo
    ? appliedPromo.discount_type === 'percentage'
      ? Math.round((subtotal * appliedPromo.discount_value) / 100)
      : appliedPromo.discount_value
    : 0

  // ✅ الإجمالي = المجموع الفرعي + الشحن - الخصم + رسوم المحفظة
  const grandTotal = Math.max(0, subtotal + (shippingCost ?? 0) - discountAmount + walletFee)

  // ✅ بناء نص العنوان الكامل من الحقول المفصّلة (للعرض والواتساب)
  const buildFullAddressText = () => {
    const parts = [
      shippingData.street && `شارع ${shippingData.street}`,
      shippingData.buildingNumber && `مبنى ${shippingData.buildingNumber}`,
      shippingData.floor && `الطابق ${shippingData.floor}`,
      shippingData.landmark && `أقرب معلم: ${shippingData.landmark}`,
    ].filter(Boolean)
    return parts.join('، ')
  }

  // ── جلب أسعار الشحن من Supabase ──────────────────────────────
  useEffect(() => {
    const fetchShippingRates = async () => {
      setShippingLoading(true)
      const { data } = await supabase
        .from('shipping_rates')
        .select('id, governorate, price, is_active')
        .eq('is_active', true)
        .order('governorate')
      setShippingRates(data || [])
      setShippingLoading(false)
    }
    fetchShippingRates()
  }, [])

  // ✅ لما العميل يغير المحافظة — يتحسب الشحن تلقائياً
  useEffect(() => {
    const city = shippingData.city.trim()
    if (!city) { setShippingCost(null); return }
    const match = shippingRates.find(r => r.governorate === city)
    setShippingCost(match ? match.price : null)
  }, [shippingData.city, shippingRates])

  // ✅ تحديد العنوان بالـ GPS: بنفتح موقع العميل ونحوّله لعنوان مكتوب (OpenStreetMap)
  const [locating, setLocating] = useState(false)

  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      toast.error('المتصفح بتاعك مش بيدعم تحديد الموقع')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=ar&addressdetails=1&zoom=18`
          )
          if (!res.ok) throw new Error('reverse geocode failed')
          const data = await res.json()
          const a = data.address || {}

          const road = a.road || a.pedestrian || a.neighbourhood || ''
          const area = a.suburb || a.neighbourhood || a.village || a.town || a.city_district || ''
          const cityName = a.city || a.town || a.village || a.county || ''
          const stateName: string = (a.state || '').replace(/^محافظة\s*/, '')
          const streetText = [road, area, cityName, stateName ? `محافظة ${stateName}` : '']
            .filter((v, i, arr) => v && arr.indexOf(v) === i)
            .join('، ')

          // نحاول نطابق المحافظة مع القايمة المتاحة للشحن
          const matchedRate = shippingRates.find(r => {
            const g = r.governorate.replace(/^محافظة\s*/, '').trim()
            return stateName && (g === stateName || stateName.includes(g) || g.includes(stateName))
          })

          setShippingData(prev => ({
            ...prev,
            street: streetText || data.display_name || prev.street,
            buildingNumber: prev.buildingNumber || a.house_number || '',
            city: matchedRate ? matchedRate.governorate : prev.city,
          }))
          toast.success('تم تحديد موقعك — راجع العنوان وكمّل باقي التفاصيل')
        } catch {
          toast.error('معرفناش نحوّل موقعك لعنوان، اكتبه يدوياً')
        } finally {
          setLocating(false)
        }
      },
      (err) => {
        setLocating(false)
        toast.error(
          err.code === err.PERMISSION_DENIED
            ? 'لازم تسمح للموقع بالوصول لموقعك من إعدادات المتصفح'
            : 'مقدرناش نحدد موقعك، حاول تاني'
        )
      },
      { enableHighAccuracy: true, timeout: 15000 }
    )
  }

  // ── Guards ────────────────────────────────────────────────────
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast.error('يجب تسجيل الدخول لإتمام الشراء')
      router.push('/signin')
    }
  }, [isAuthenticated, authLoading, router])

  useEffect(() => {
    if (items.length === 0 && !orderComplete) router.push('/shop')
  }, [items, orderComplete, router])

  useEffect(() => {
    if (user) setShippingData(prev => ({ ...prev, fullName: prev.fullName || user.name }))
  }, [user])

  // ── Helpers ───────────────────────────────────────────────────
  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP' }).format(price)

  const validateShipping = () => {
    const { fullName, phone, street, buildingNumber, floor, landmark, city } = shippingData

    if (!fullName || !phone || !city) {
      toast.error('يرجى ملء جميع حقول الشحن'); return false
    }

    // ✅ التحقق من حقول العنوان المفصّلة — كل حقل إجباري لوحده
    if (!street.trim()) {
      toast.error('يرجى إدخال اسم الشارع'); return false
    }
    if (!buildingNumber.trim()) {
      toast.error('يرجى إدخال اسم/رقم المبنى'); return false
    }
    if (!floor.trim()) {
      toast.error('يرجى إدخال رقم الطابق'); return false
    }
    if (!landmark.trim()) {
      toast.error('يرجى إدخال أقرب معلم'); return false
    }

    if (fullName.trim().split(/\s+/).length < 3) {
      toast.error('يرجى إدخال الاسم ثلاثياً'); return false
    }
    if (phone.replace(/\D/g, '').length < 10) {
      toast.error('رقم الهاتف غير صحيح'); return false
    }
    if (shippingCost === null) {
      toast.error('المحافظة اللي اخترتها مش متاحة للشحن حالياً — اختار محافظة تانية أو تواصل معنا')
      return false
    }
    return true
  }

  const handleNextStep = () => {
    if (currentStep === 'shipping' && validateShipping()) setCurrentStep('payment')
    else if (currentStep === 'payment') setCurrentStep('confirmation')
  }

  const handlePreviousStep = () => {
    setPaymentError(null)
    if (currentStep === 'payment') setCurrentStep('shipping')
    else if (currentStep === 'confirmation') setCurrentStep('payment')
  }

  // ── كوبون الخصم ───────────────────────────────────────────────
  const handleApplyPromo = async () => {
    const code = promoInput.trim().toUpperCase()
    if (!code) return
    setPromoLoading(true)
    setPromoError(null)
    const { data, error } = await supabase
      .from('promo_codes')
      .select('id, code, discount_type, discount_value, min_order_amount, max_uses, used_count, expires_at, is_active')
      .eq('code', code)
      .eq('is_active', true)
      .maybeSingle()
    if (error || !data) { setPromoError('هذا الكوبون غير صالح أو غير موجود'); setPromoLoading(false); return }
    if (data.expires_at && new Date(data.expires_at) < new Date()) { setPromoError('انتهت صلاحية هذا الكوبون'); setPromoLoading(false); return }
    if (data.max_uses !== null && data.used_count >= data.max_uses) { setPromoError('تم استنفاد عدد مرات استخدام هذا الكوبون'); setPromoLoading(false); return }
    if (subtotal < data.min_order_amount) { setPromoError(`الحد الأدنى لاستخدام هذا الكوبون هو ${formatPrice(data.min_order_amount)}`); setPromoLoading(false); return }
    setAppliedPromo(data)
    toast.success(`تم تطبيق الكوبون! وفّرت ${data.discount_type === 'percentage' ? `${data.discount_value}%` : formatPrice(data.discount_value)} 🎉`)
    setPromoLoading(false)
  }

  const handleRemovePromo = () => {
    setAppliedPromo(null)
    setPromoInput('')
    setPromoError(null)
  }

  // ── تأكيد الطلب ───────────────────────────────────────────────
  const handlePlaceOrder = async () => {
    if (isPlacingOrderRef.current) return
    isPlacingOrderRef.current = true
    if (!user) { isPlacingOrderRef.current = false; return }
    setIsProcessing(true)
    setPaymentError(null)

    try {
      // ✅ بناء object العنوان المفصّل اللي هيتخزن كـ jsonb في shipping_address
      const detailedAddress = {
        street: shippingData.street,
        buildingNumber: shippingData.buildingNumber,
        floor: shippingData.floor,
        landmark: shippingData.landmark,
        governorate: shippingData.city,
        country: shippingData.country,
        postalCode: shippingData.postalCode,
        fullAddressText: buildFullAddressText(),
      }

      const paymentRequest: PaymentRequest = {
        method: paymentMethod,
        amount: grandTotal,
        currency: 'EGP',
        items: items.map(item => ({
          productId: item.product.id,
          // المقاس والإطار المختارين — السيرفر بيحسب سعرهم من الداتابيز
          sizeId: item.selectedSize?.id ?? null,
          frameId: item.selectedFrame?.id ?? null,
          title: item.product.titleAr,
          price: item.product.price,
          quantity: item.quantity,
          image: item.product.image,
        })),
        customer: {
          id: user.id,
          name: shippingData.fullName,
          email: user.email,
          phone: shippingData.phone,
        },
        shipping: {
          // ✅ بنبعت العنوان كـ object كامل بدل نص واحد
          address: detailedAddress,
          city: shippingData.city,
          country: shippingData.country,
          postalCode: shippingData.postalCode,
        },
        // ✅ بنبعت id الكوبون للسيرفر عشان يزوّد used_count بشكل ذرّي
        // بدل ما يتعمل هنا من المتصفح (كان ده سبب الـ race condition)
        ...(appliedPromo ? { promoCode: { id: appliedPromo.id, userId: user.id } } : {}),
      }

      // السيرفر بيتحقق من هوية العميل من الـ token ده (مش من البيانات المبعوتة)
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.access_token) {
        setPaymentError({ type: 'error', message: 'الجلسة انتهت، سجّل دخولك تاني وكمّل الطلب.' })
        setIsProcessing(false)
        return
      }

      const response = await fetch('/api/checkout/process-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(paymentRequest),
      })

      const result: PaymentResponse = await response.json()

      if (!result.success) {
        setPaymentError({ type: result.status as any, message: result.messageAr })
        if (currentStep === 'confirmation') setCurrentStep('payment')
        toast.error(result.messageAr)
        setIsProcessing(false)
        isPlacingOrderRef.current = false
        return
      }

      // ✅ تحديث المخزون وزيادة عداد استخدام الكوبون بقى بيحصلوا بشكل
      // ذرّي جوه /api/checkout/process-payment (decrement_stock_for_order
      // و redeem_promo_code) بدل ما يتعملوا هنا من المتصفح بقراءة-ثم-
      // كتابة منفصلة، عشان نمنع الـ race condition لو اتنين عملاء
      // اشتروا نفس آخر قطعة أو استخدموا نفس الكوبون المحدود في نفس اللحظة.

      setTransactionId(result.transactionId || null)
      setOrderId(result.transactionId || null)
      // الأرقام النهائية بتيجي من السيرفر (هي اللي اتحاسب عليها العميل فعلاً)
      setFinalTotal(result.order?.total ?? grandTotal)
      setFinalShippingCost(result.order?.shippingCost ?? shippingCost ?? 0)
      setOrderComplete(true)
      clearCart()
      setIsProcessing(false)

      confetti({
        particleCount: 150, spread: 100, origin: { y: 0.6 },
        colors: ['#C9A227', '#FFD700', '#B8860B', '#FAFAF5'],
      })
      toast.success('تم استلام طلبك!')
    } catch (error) {
      console.error('Payment error:', error)
      setPaymentError({ type: 'error', message: 'حدث خطأ غير متوقع. يرجى المحاولة مرة أخرى.' })
      toast.error('حدث خطأ غير متوقع')
      setIsProcessing(false)
    } finally {
      isPlacingOrderRef.current = false
    }
  }

  const copyTransactionId = () => {
    if (transactionId) {
      navigator.clipboard.writeText(transactionId)
      setCopiedTxn(true)
      toast.success('تم نسخ رقم المعاملة')
      setTimeout(() => setCopiedTxn(false), 2000)
    }
  }

  const steps = [
    { id: 'shipping', label: 'الشحن', icon: Truck },
    { id: 'payment', label: 'الدفع', icon: CreditCard },
    { id: 'confirmation', label: 'التأكيد', icon: CheckCircle2 },
  ]
  const getStepIndex = (step: CheckoutStep) => steps.findIndex(s => s.id === step)
  const progress = ((getStepIndex(currentStep) + 1) / steps.length) * 100

  if (authLoading || (!isAuthenticated && !orderComplete)) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 py-8">
          <div className="container mx-auto px-4 max-w-4xl">
            <Skeleton className="h-12 w-48 mb-8" />
            <Skeleton className="h-96 w-full" />
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  // ── شاشة النجاح ──────────────────────────────────────────────
  if (orderComplete) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 py-16">
          <div className="container mx-auto px-4 max-w-2xl text-center">
            <div className="animate-fade-in-up">
              <div className="w-28 h-28 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mx-auto mb-6 border-2 border-primary/30">
                <PartyPopper className="h-14 w-14 text-primary" />
              </div>
              <h1 className="text-3xl font-bold font-serif mb-2">تمت العملية بنجاح!</h1>
              <p className="text-xl text-primary font-medium mb-6">شكراً لك على ثقتك بopal gallery</p>

              <Card className="mb-8 border-primary/20 text-right overflow-hidden">
                <div className="bg-gradient-to-l from-primary/10 to-transparent p-4 border-b border-primary/10">
                  <div className="flex items-center gap-3 justify-end">
                    <div>
                      <p className="text-sm text-muted-foreground">رقم الطلب</p>
                      <p className="font-mono font-bold text-lg">{orderId?.slice(-8)}</p>
                    </div>
                    <Receipt className="h-10 w-10 text-primary" />
                  </div>
                </div>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    {transactionId && (
                      <>
                        <div className="flex justify-between items-center">
                          <button onClick={copyTransactionId} className="flex items-center gap-1 text-sm text-primary hover:underline">
                            {copiedTxn ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                            {copiedTxn ? 'تم النسخ' : 'نسخ'}
                          </button>
                          <span className="font-mono text-xs bg-muted px-2 py-1 rounded">{transactionId}</span>
                          <span className="text-muted-foreground text-sm">رقم المعاملة</span>
                        </div>
                        <Separator />
                      </>
                    )}

                    {/* ✅ تفاصيل الشحن في شاشة النجاح */}
                    <div className="flex justify-between">
                      <span className="font-medium">{formatPrice(finalShippingCost)}</span>
                      <span className="text-muted-foreground flex items-center gap-1">
                        <Truck className="h-4 w-4" /> مصاريف الشحن
                      </span>
                    </div>
                    <Separator />

                    {appliedPromo && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-green-600 font-medium">- {formatPrice(discountAmount)}</span>
                          <span className="text-muted-foreground">خصم كوبون ({appliedPromo.code})</span>
                        </div>
                        <Separator />
                      </>
                    )}

                    <div className="flex justify-between">
                      <span className="text-primary font-medium">
                        {paymentMethod === 'cod' ? 'بانتظار التوصيل' : 'بانتظار المراجعة'}
                      </span>
                      <span className="text-muted-foreground">حالة الطلب</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="font-bold text-lg">{formatPrice(finalTotal)}</span>
                      <span className="text-muted-foreground">المبلغ الإجمالي</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between items-center">
                      <span className="flex items-center gap-2">
                        {(paymentMethod === 'mobile_wallet' || paymentMethod === 'instapay') && <Smartphone className="h-4 w-4" />}
                        {paymentMethod === 'cod' && <Banknote className="h-4 w-4" />}
                        {paymentMethod === 'mobile_wallet'
                          ? 'محفظة إلكترونية'
                          : paymentMethod === 'instapay'
                            ? 'إنستاباي'
                            : 'الدفع عند الاستلام'}
                      </span>
                      <span className="text-muted-foreground">طريقة الدفع</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <p className="text-muted-foreground mb-8">سيصلك إشعار على بريدك الإلكتروني بتفاصيل الطلب.</p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild size="lg" className="gap-2">
                  <Link href="/profile"><Package className="h-5 w-5" />تتبع طلبك</Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="gap-2">
                  <Link href="/shop">متابعة التسوق<ArrowLeft className="h-5 w-5" /></Link>
                </Button>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  // ── الشيكاوت الرئيسي ─────────────────────────────────────────
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 py-8">
        <div className="container mx-auto px-4">
          <div className="max-w-5xl mx-auto">

            {/* Header + Progress */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold font-serif mb-4">إتمام الشراء</h1>
              <div className="mb-4"><Progress value={progress} className="h-2" /></div>
              <div className="flex justify-between">
                {steps.map((step, index) => {
                  const StepIcon = step.icon
                  const isActive = step.id === currentStep
                  const isComplete = getStepIndex(currentStep) > index
                  return (
                    <div key={step.id} className={`flex items-center gap-2 ${isActive ? 'text-primary' : isComplete ? 'text-green-600' : 'text-muted-foreground'}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${isActive ? 'bg-primary text-primary-foreground' : isComplete ? 'bg-green-600 text-white' : 'bg-muted'}`}>
                        {isComplete ? <CheckCircle2 className="h-5 w-5" /> : <StepIcon className="h-4 w-4" />}
                      </div>
                      <span className="hidden sm:inline font-medium">{step.label}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="grid lg:grid-cols-3 gap-8">

              {/* ── المحتوى الرئيسي ── */}
              <div className="lg:col-span-2">

                {paymentError && (
                  <Alert variant="destructive" className="mb-6">
                    <XCircle className="h-5 w-5" />
                    <AlertTitle>
                      {paymentError.type === 'insufficient_funds' && 'رصيد غير كافٍ'}
                      {paymentError.type === 'invalid_card' && 'بطاقة غير صالحة'}
                      {paymentError.type === 'expired_card' && 'بطاقة منتهية الصلاحية'}
                      {paymentError.type === 'declined' && 'تم رفض البطاقة'}
                      {paymentError.type === 'error' && 'خطأ في العملية'}
                    </AlertTitle>
                    <AlertDescription>{paymentError.message}</AlertDescription>
                  </Alert>
                )}

                {/* ── خطوة الشحن ── */}
                {currentStep === 'shipping' && (
                  <Card className="border-primary/10">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Truck className="h-5 w-5 text-primary" /> معلومات الشحن
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="fullName">الاسم ثلاثي</Label>
                          <Input id="fullName" value={shippingData.fullName} onChange={e => setShippingData({ ...shippingData, fullName: e.target.value })} placeholder="أدخل اسمك الكامل" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="phone">رقم الهاتف</Label>
                          <Input id="phone" value={shippingData.phone} onChange={e => setShippingData({ ...shippingData, phone: e.target.value })} placeholder="01xxxxxxxxx" dir="ltr" className="text-left" />
                        </div>
                      </div>

                      {/* ✅ حقول العنوان المفصّلة — كل واحد لوحده وإجباري */}
                      <div className="space-y-4 p-4 rounded-lg bg-muted/40 border border-border">
                        <p className="text-sm font-medium flex items-center gap-1">
                          <MapPin className="h-4 w-4 text-primary" /> تفاصيل العنوان (إجبارية)
                        </p>

                        <Button
                          type="button"
                          variant="outline"
                          className="w-full gap-2"
                          onClick={handleUseMyLocation}
                          disabled={locating}
                        >
                          {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4 text-primary" />}
                          {locating ? 'جاري تحديد موقعك...' : 'استخدم موقعي الحالي (GPS)'}
                        </Button>

                        <div className="grid sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="street">العنوان بالتفصيل *</Label>
                            <Input
                              id="street"
                              value={shippingData.street}
                              onChange={e => setShippingData({ ...shippingData, street: e.target.value })}
                              placeholder="مثل : المحافظه / المركز /والبلد"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="buildingNumber" className="flex items-center gap-1">
                              <Building2 className="h-3.5 w-3.5 text-primary" /> اسم / رقم المبنى *
                            </Label>
                            <Input
                              id="buildingNumber"
                              value={shippingData.buildingNumber}
                              onChange={e => setShippingData({ ...shippingData, buildingNumber: e.target.value })}
                              placeholder="مثال: عمارة 15"
                            />
                          </div>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="floor" className="flex items-center gap-1">
                              <Layers className="h-3.5 w-3.5 text-primary" /> الطابق *
                            </Label>
                            <Input
                              id="floor"
                              value={shippingData.floor}
                              onChange={e => setShippingData({ ...shippingData, floor: e.target.value })}
                              placeholder="مثال: الطابق الثالث"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="landmark" className="flex items-center gap-1">
                              <Landmark className="h-3.5 w-3.5 text-primary" /> أقرب معلم *
                            </Label>
                            <Input
                              id="landmark"
                              value={shippingData.landmark}
                              onChange={e => setShippingData({ ...shippingData, landmark: e.target.value })}
                              placeholder="مثال: جنب صيدلية ...."
                            />
                          </div>
                        </div>
                      </div>

                      {/* ✅ اختيار المحافظة من قائمة مع حساب الشحن تلقائياً */}
                      <div className="space-y-2">
                        <Label htmlFor="city" className="flex items-center gap-1">
                          <MapPin className="h-4 w-4 text-primary" /> المحافظة *
                        </Label>
                        {shippingLoading ? (
                          <div className="h-10 bg-muted rounded-md animate-pulse" />
                        ) : (
                          <select
                            id="city"
                            value={shippingData.city}
                            onChange={e => setShippingData({ ...shippingData, city: e.target.value })}
                            style={{
                              width: '100%', padding: '8px 12px', borderRadius: 8,
                              border: '1px solid #e5e7eb', fontSize: 14,
                              background: '#fff', color: shippingData.city ? '#111' : '#9ca3af',
                              outline: 'none', cursor: 'pointer',
                            }}
                          >
                            <option value="">اختر محافظتك...</option>
                            {shippingRates.map(rate => (
                              <option key={rate.id} value={rate.governorate}>
                                {rate.governorate} — {rate.price === 0 ? 'شحن مجاني' : `${rate.price} ج.م`}
                              </option>
                            ))}
                          </select>
                        )}

                        {/* ✅ بطاقة سعر الشحن تظهر تلقائياً بعد اختيار المحافظة */}
                        {shippingData.city && shippingCost !== null && (
                          <div style={{
                            display: 'flex', alignItems: 'center', gap: 10,
                            background: shippingCost === 0 ? 'rgba(22,163,74,0.07)' : 'rgba(201,168,76,0.08)',
                            border: shippingCost === 0 ? '1.5px solid #16a34a' : '1.5px solid #C9A84C',
                            borderRadius: 8, padding: '10px 14px', marginTop: 6,
                          }}>
                            <Truck size={18} style={{ color: shippingCost === 0 ? '#16a34a' : '#C9A84C', flexShrink: 0 }} />
                            <div>
                              <p style={{ fontSize: 13, fontWeight: 700, color: shippingCost === 0 ? '#16a34a' : '#0A1729' }}>
                                {shippingCost === 0 ? '🎉 شحن مجاني لمحافظتك!' : `مصاريف الشحن إلى ${shippingData.city}: ${shippingCost.toLocaleString('ar-EG')} ج.م`}
                              </p>
                              <p style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                                سيُضاف للإجمالي عند التأكيد
                              </p>
                            </div>
                          </div>
                        )}

                        {shippingData.city && shippingCost === null && (
                          <p style={{ fontSize: 12, color: '#dc2626', marginTop: 4 }}>
                            ⚠️ هذه المحافظة غير متاحة للشحن حالياً — تواصل معنا
                          </p>
                        )}
                      </div>

                    </CardContent>
                  </Card>
                )}

                {/* ── خطوة الدفع ── */}
                {currentStep === 'payment' && (
                  <div className="space-y-4">
                    <Card className="border-primary/10">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <CreditCard className="h-5 w-5 text-primary" /> اختر طريقة الدفع
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <RadioGroup value={paymentMethod} onValueChange={value => setPaymentMethod(value as PaymentMethod)} className="space-y-4">
                          <div className={`rounded-lg border-2 p-4 cursor-pointer ${paymentMethod === 'cod' ? 'border-primary bg-primary/5' : 'border-border'}`} onClick={() => setPaymentMethod('cod')}>
                            <div className="flex items-center gap-3">
                              <RadioGroupItem value="cod" id="cod" />
                              <Label htmlFor="cod" className="cursor-pointer font-bold">الدفع عند الاستلام</Label>
                            </div>
                          </div>

                          <div className={`rounded-lg border-2 p-4 cursor-pointer ${paymentMethod === 'mobile_wallet' ? 'border-primary bg-primary/5' : 'border-border'}`} onClick={() => setPaymentMethod('mobile_wallet')}>
                            <div className="flex items-center gap-3 mb-2">
                              <RadioGroupItem value="mobile_wallet" id="mobile_wallet" />
                              <Label htmlFor="mobile_wallet" className="cursor-pointer font-bold">
                                محفظة إلكترونية (فودافون / اتصالات / أورانج)
                              </Label>
                            </div>
                            {paymentMethod === 'mobile_wallet' && (
                              <div className="mt-4 p-4 bg-muted rounded-lg space-y-4">
                                <p className="text-sm">يرجى تحويل المبلغ الإجمالي إلى الرقم التالي:</p>
                                <div className="bg-[#F7F4ED] text-[#142420] p-3 rounded font-mono font-bold text-center border text-lg" dir="ltr">01027482706</div>
                                <p className="text-xs text-muted-foreground">بعد إتمام التحويل، يرجى إرسال صورة الإيصال عبر واتساب لتوثيق طلبك.</p>
                                <Button
                                  className="w-full bg-green-600 hover:bg-green-700 mt-2"
                                  onClick={() => {
                                    const itemsList = items.map(item => `• ${item.product.titleAr} (${item.quantity} × ${formatPrice(item.product.price)})`).join('\n')
                                    const message = `مرحباً، أرغب في تأكيد طلبي الجديد.\n\nتفاصيل الطلب:\n${itemsList}\n\nالمجموع الفرعي: ${formatPrice(subtotal)}\nمصاريف الشحن (${shippingData.city}): ${formatPrice(shippingCost ?? 0)}${appliedPromo ? `\nخصم كوبون (${appliedPromo.code}): - ${formatPrice(discountAmount)}` : ''}\nرسوم سحب المحفظة: ${formatPrice(walletFee)}\nالإجمالي: ${formatPrice(grandTotal)}\n\nبيانات الشحن:\nالعنوان: ${buildFullAddressText()}\nالمحافظة: ${shippingData.city}\nرقم الهاتف: ${shippingData.phone}\n\nيرجى توثيق عملية التحويل.`
                                    const whatsappUrl = `whatsapp://send?phone=${WHATSAPP_PHONE}&text=${encodeURIComponent(message)}`
                                    const webUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`
                                    window.location.href = whatsappUrl
                                    setTimeout(() => window.open(webUrl, '_blank'), 1000)
                                  }}
                                >
                                  إرسال تفاصيل الطلب عبر واتساب
                                </Button>
                              </div>
                            )}
                          </div>

                          <div className={`rounded-lg border-2 p-4 cursor-pointer ${paymentMethod === 'instapay' ? 'border-primary bg-primary/5' : 'border-border'}`} onClick={() => setPaymentMethod('instapay')}>
                            <div className="flex items-center gap-3 mb-2">
                              <RadioGroupItem value="instapay" id="instapay" />
                              <Label htmlFor="instapay" className="cursor-pointer font-bold">
                                إنستاباي (InstaPay)
                              </Label>
                            </div>
                            {paymentMethod === 'instapay' && (
                              <div className="mt-4 p-4 bg-muted rounded-lg space-y-4">
                                <p className="text-sm">يرجى تحويل المبلغ الإجمالي عبر إنستاباي إلى الحساب التالي:</p>
                                <div className="bg-[#F7F4ED] text-[#142420] p-3 rounded font-mono font-bold text-center border text-lg" dir="ltr">
                                  zeyad — 01027482706
                                </div>
                                <p className="text-xs text-muted-foreground">بعد إتمام التحويل، يرجى إرسال صورة الإيصال عبر واتساب لتوثيق طلبك.</p>
                                <Button
                                  className="w-full bg-green-600 hover:bg-green-700 mt-2"
                                  onClick={() => {
                                    const itemsList = items.map(item => `• ${item.product.titleAr} (${item.quantity} × ${formatPrice(item.product.price)})`).join('\n')
                                    const message = `مرحباً، أرغب في تأكيد طلبي الجديد (إنستاباي).\n\nتفاصيل الطلب:\n${itemsList}\n\nالمجموع الفرعي: ${formatPrice(subtotal)}\nمصاريف الشحن (${shippingData.city}): ${formatPrice(shippingCost ?? 0)}${appliedPromo ? `\nخصم كوبون (${appliedPromo.code}): - ${formatPrice(discountAmount)}` : ''}\nالإجمالي: ${formatPrice(grandTotal)}\n\nبيانات الشحن:\nالعنوان: ${buildFullAddressText()}\nالمحافظة: ${shippingData.city}\nرقم الهاتف: ${shippingData.phone}\n\nيرجى توثيق عملية التحويل.`
                                    const whatsappUrl = `whatsapp://send?phone=${WHATSAPP_PHONE}&text=${encodeURIComponent(message)}`
                                    const webUrl = `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(message)}`
                                    window.location.href = whatsappUrl
                                    setTimeout(() => window.open(webUrl, '_blank'), 1000)
                                  }}
                                >
                                  إرسال تفاصيل الطلب عبر واتساب
                                </Button>
                              </div>
                            )}
                          </div>
                        </RadioGroup>
                      </CardContent>
                    </Card>

                    {/* كوبون الخصم */}
                    <Card className="border-primary/10">
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-base">
                          <Tag className="h-4 w-4 text-primary" /> كوبون الخصم
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {appliedPromo ? (
                          <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                            <button onClick={handleRemovePromo} className="text-muted-foreground hover:text-destructive transition-colors">
                              <X className="h-4 w-4" />
                            </button>
                            <div className="flex items-center gap-3">
                              <div className="text-right">
                                <p className="text-sm font-bold text-green-700">{appliedPromo.code}</p>
                                <p className="text-xs text-green-600">
                                  وفّرت {appliedPromo.discount_type === 'percentage' ? `${appliedPromo.discount_value}%` : formatPrice(appliedPromo.discount_value)}
                                  {' '}= {formatPrice(discountAmount)}
                                </p>
                              </div>
                              <div className="w-8 h-8 rounded-full bg-green-600 flex items-center justify-center flex-shrink-0">
                                <Check className="h-4 w-4 text-white" />
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex gap-2">
                              <Button onClick={handleApplyPromo} disabled={promoLoading || !promoInput.trim()} className="shrink-0">
                                {promoLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'تطبيق'}
                              </Button>
                              <Input
                                value={promoInput}
                                onChange={e => { setPromoInput(e.target.value.toUpperCase()); setPromoError(null) }}
                                onKeyDown={e => e.key === 'Enter' && handleApplyPromo()}
                                placeholder="أدخل كود الخصم"
                                dir="ltr"
                                className="text-left font-mono tracking-widest"
                              />
                            </div>
                            {promoError && (
                              <p className="text-xs text-destructive flex items-center gap-1">
                                <XCircle className="h-3 w-3" /> {promoError}
                              </p>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* ── خطوة التأكيد ── */}
                {currentStep === 'confirmation' && (
                  <Card className="border-primary/10">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-primary" /> مراجعة الطلب
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">

                      <Accordion type="single" collapsible defaultValue="shipping">
                        <AccordionItem value="shipping" className="border rounded-lg px-4">
                          <AccordionTrigger className="hover:no-underline">
                            <span className="flex items-center gap-2"><Truck className="h-4 w-4 text-primary" />عنوان الشحن</span>
                          </AccordionTrigger>
                          <AccordionContent>
                            <div className="bg-muted p-4 rounded-lg text-sm space-y-1">
                              <p className="font-medium">{shippingData.fullName}</p>
                              <p>شارع: {shippingData.street}</p>
                              <p>المبنى: {shippingData.buildingNumber}</p>
                              <p>الطابق: {shippingData.floor}</p>
                              <p>أقرب معلم: {shippingData.landmark}</p>
                              <p>{shippingData.city}</p>
                              <p dir="ltr" className="text-left">{shippingData.phone}</p>
                              {/* ✅ سعر الشحن في صفحة المراجعة */}
                              <div style={{ marginTop: 8, padding: '6px 10px', background: 'rgba(201,168,76,0.08)', borderRadius: 6, display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ fontWeight: 700, color: '#C9A84C' }}>{shippingCost === 0 ? 'مجاني 🎉' : `${(shippingCost ?? 0).toLocaleString('ar-EG')} ج.م`}</span>
                                <span style={{ color: '#6b7280', fontSize: 12 }}>مصاريف الشحن</span>
                              </div>
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>

                      <div>
                        <h3 className="font-medium mb-2 flex items-center gap-2">
                          <CreditCard className="h-4 w-4 text-primary" /> طريقة الدفع
                        </h3>
                        <div className="bg-muted p-4 rounded-lg text-sm flex items-center gap-3">
                          {paymentMethod === 'mobile_wallet' && (
                            <><div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center"><Smartphone className="h-5 w-5 text-white" /></div><div><p className="font-medium">محفظة إلكترونية</p></div></>
                          )}
                          {paymentMethod === 'instapay' && (
                            <><div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center"><Smartphone className="h-5 w-5 text-white" /></div><div><p className="font-medium">إنستاباي</p></div></>
                          )}
                          {paymentMethod === 'cod' && (
                            <><div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center"><Banknote className="h-5 w-5 text-white" /></div><div><p className="font-medium">الدفع عند الاستلام</p><p className="text-muted-foreground">سيتم الدفع نقداً عند التوصيل</p></div></>
                          )}
                        </div>
                      </div>

                      {appliedPromo && (
                        <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                          <span className="text-green-700 font-medium text-sm">- {formatPrice(discountAmount)}</span>
                          <span className="flex items-center gap-2 text-sm text-green-700">
                            <Tag className="h-4 w-4" /> كوبون خصم: {appliedPromo.code}
                          </span>
                        </div>
                      )}

                      <div>
                        <h3 className="font-medium mb-2 flex items-center gap-2">
                          <Package className="h-4 w-4 text-primary" /> المنتجات ({items.length})
                        </h3>
                        <div className="space-y-3">
                          {items.map(item => (
                            <div key={item.product.id} className="flex items-center gap-3 bg-muted p-3 rounded-lg">
                              <div className="relative w-14 h-14 rounded overflow-hidden flex-shrink-0">
                                <Image src={item.product.image} alt={item.product.titleAr} fill className="object-cover" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm truncate">{item.product.titleAr}</p>
                                <p className="text-xs text-muted-foreground">الكمية: {item.quantity}</p>
                              </div>
                              <p className="font-medium text-sm">{formatPrice(item.product.price * item.quantity)}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* أزرار التنقل */}
                <div className="flex justify-between mt-6">
                  {currentStep !== 'shipping' ? (
                    <Button variant="outline" onClick={handlePreviousStep}>
                      <ArrowRight className="ml-2 h-4 w-4" /> السابق
                    </Button>
                  ) : (
                    <Button variant="outline" asChild>
                      <Link href="/shop"><ArrowRight className="ml-2 h-4 w-4" />العودة للتسوق</Link>
                    </Button>
                  )}
                  {currentStep !== 'confirmation' ? (
                    <Button onClick={handleNextStep}>
                      التالي <ArrowLeft className="mr-2 h-4 w-4" />
                    </Button>
                  ) : (
                    <Button onClick={handlePlaceOrder} disabled={isProcessing} size="lg">
                      {isProcessing ? (
                        <><Loader2 className="ml-2 h-5 w-5 animate-spin" />جاري معالجة الدفع...</>
                      ) : (
                        <><CheckCircle2 className="ml-2 h-5 w-5" />تأكيد الطلب</>
                      )}
                    </Button>
                  )}
                </div>
              </div>

              {/* ── ملخص الطلب ── */}
              <div className="lg:col-span-1">
                <Card className="sticky top-24 border-primary/10">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ShoppingCart className="h-5 w-5 text-primary" /> ملخص الطلب
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {items.map(item => (
                        <div key={item.product.id} className="flex items-center gap-3">
                          <div className="relative w-14 h-14 rounded-md overflow-hidden flex-shrink-0">
                            <Image src={item.product.image} alt={item.product.titleAr} fill className="object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{item.product.titleAr}</p>
                            <p className="text-xs text-muted-foreground">×{item.quantity}</p>
                          </div>
                          <p className="font-medium text-sm">{formatPrice(item.product.price * item.quantity)}</p>
                        </div>
                      ))}

                      <Separator />

                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">المجموع الفرعي</span>
                          <span>{formatPrice(subtotal)}</span>
                        </div>

                        {/* ✅ سعر الشحن في الـ sidebar */}
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">الشحن</span>
                          {shippingCost === null ? (
                            <span className="text-muted-foreground text-xs">اختر المحافظة</span>
                          ) : shippingCost === 0 ? (
                            <span className="text-green-600 font-medium">مجاني 🎉</span>
                          ) : (
                            <span className="text-amber-600 font-medium">{formatPrice(shippingCost)}</span>
                          )}
                        </div>

                        {appliedPromo && discountAmount > 0 && (
                          <div className="flex justify-between text-green-600">
                            <span>- {formatPrice(discountAmount)}</span>
                            <span className="flex items-center gap-1">
                              <Tag className="h-3 w-3" /> {appliedPromo.code}
                            </span>
                          </div>
                        )}

                        {paymentMethod === 'mobile_wallet' && walletFee > 0 && (
                          <div className="flex justify-between text-amber-600">
                            <span>{formatPrice(walletFee)}</span>
                            <span>رسوم سحب المحفظة</span>
                          </div>
                        )}
                      </div>

                      <Separator />

                      <div className="flex justify-between text-lg font-bold">
                        <span className="text-primary">
                          {shippingCost === null ? '—' : formatPrice(grandTotal)}
                        </span>
                        <span>الإجمالي</span>
                      </div>

                      {shippingCost === null && (
                        <p className="text-xs text-muted-foreground text-center">
                          اختر المحافظة لمعرفة الإجمالي النهائي
                        </p>
                      )}

                      <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground pt-4 border-t">
                        <Shield className="h-4 w-4 text-green-600" />
                        <span>معاملة آمنة 100%</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
