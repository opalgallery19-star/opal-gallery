'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import {
  Search, ShoppingCart, Eye, Package, MapPin, Phone, User,
  Truck, Plus, Trash2, CheckCircle2, Circle, Printer,
} from 'lucide-react'
import { toast } from 'sonner'
import { ORDER_STATUS_AR, ORDER_STATUS_COLORS, type OrderStatus } from '@/lib/types'
import type { ShippingTracking, ShippingEvent } from '@/lib/types'

// ================================================================
// ✅ نوع الطلب مطابق فعلياً لأعمدة جدول orders في Supabase
//    (id, created_at, status, transaction_id, payment_method,
//     total_amount, items, shipping_address, customer_name,
//     customer_email, user_id, payment_proof)
// ================================================================

// ✅ نوع عنصر الطلب — بيدعم الشكلين مع بعض:
//    - الشكل الجديد (من صفحة الـ checkout الحالية): title / image
//    - الشكل القديم المتوقع سابقاً: productTitle / productImage
//    عشان الطلبات القديمة والجديدة تتعرض صح مهما كان مصدرها
type SupabaseOrderItem = {
  productId: string
  quantity: number
  price: number
  // الأسماء الفعلية اللي بتتبعت من صفحة الـ checkout
  title?: string
  image?: string
  // أسماء بديلة قديمة (لو موجودة في طلبات قديمة)
  productTitle?: string
  productImage?: string
  selectedSize?: string
  selectedFrame?: string
}

// ✅ نوع بيانات العنوان — بيدعم الشكل الجديد (من صفحة الـ checkout الحالية)
//    والشكل القديم مع بعض، عشان الطلبات القديمة والجديدة تتعرض صح
type SupabaseShippingAddress = {
  // الحقول الجديدة
  street?: string
  buildingNumber?: string
  floor?: string
  landmark?: string
  governorate?: string
  fullAddressText?: string
  // الحقول القديمة
  fullName?: string
  phone?: string
  address?: string
  city?: string
  country?: string
  postalCode?: string
}

type SupabaseOrder = {
  id: number
  user_id: string
  customer_name: string
  customer_email: string
  items: SupabaseOrderItem[]
  total_amount: number
  status: OrderStatus
  // ✅ shipping_address عمود من نوع jsonb في الداتابيز.
  //    Supabase بيرجّعه أوتوماتيك كـ object جاهز (مش نص)،
  //    لكن ممكن كمان يكون نص عادي (طلبات قديمة جداً) أو null
  shipping_address: string | Record<string, any> | null
  payment_method: string
  transaction_id: string | null
  payment_proof: string | null
  created_at: string
}

const DEFAULT_EVENTS: Omit<ShippingEvent, 'id' | 'date'>[] = [
  { status: 'إنشاء الأوردر', description: 'تم استلام طلبك بنجاح', completed: false },
  { status: 'إستلام الأوردر', description: 'تم استلام الطلب من المتجر', completed: false },
  { status: 'جاري العمل', description: 'جاري تجهيز شحنتك', completed: false },
  { status: 'في الطريق إليك', description: 'الشحنة في الطريق إليك', completed: false },
  { status: 'تم التوصيل', description: 'تم توصيل الشحنة بنجاح', completed: false },
]

const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 6)}`

// ✅ صورة بديلة (SVG بسيط) تُستخدم لو مفيش صورة للمنتج خالص
// عشان مايحصلش كراش في next/image لما src تبقى undefined
const FALLBACK_IMAGE =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiB2aWV3Qm94PSIwIDAgMTAwIDEwMCI+PHJlY3Qgd2lkdGg9IjEwMCIgaGVpZ2h0PSIxMDAiIGZpbGw9IiNlNWU3ZWIiLz48cGF0aCBkPSJNMzAgNzBMNDUgNTBMNTUgNjBMNzAgNDBMNzUgNzBaIiBmaWxsPSIjOWNhM2FmIi8+PGNpcmNsZSBjeD0iMzUiIGN5PSIzNSIgcj0iOCIgZmlsbD0iIzljYTNhZiIvPjwvc3ZnPg=='

// ✅ ترجمة طريقة الدفع لعرضها في ورقة الطباعة
const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cod: 'الدفع عند الاستلام',
  mobile_wallet: 'محفظة إلكترونية',
  instapay: 'إنستاباي',
}

// ✅ هيلبرز آمنة لقراءة اسم وصورة المنتج مهما كان اسم الحقل المخزّن
const getItemTitle = (item: SupabaseOrderItem): string =>
  item.productTitle || item.title || 'منتج'

const getItemImage = (item: SupabaseOrderItem): string =>
  item.productImage || item.image || FALLBACK_IMAGE

// ================================================================
// ✅ helper آمن لفك تشفير عنوان الشحن (متخزن كـ string في الداتابيز)
//    بيرجع نوع مميز (kind) عشان نفرّق في الواجهة بين:
//    - structured: JSON صحيح فيه بيانات منظمة (fullName, address, ...)
//    - plain: نص عادي قديم (مش JSON) — نعرضه كما هو بدل ما نقول "تعذّر القراءة"
//    - null: مفيش عنوان خالص (فاضي أو غير موجود)
// ================================================================
type ParsedShippingAddress =
  | { kind: 'structured'; data: SupabaseShippingAddress }
  | { kind: 'plain'; text: string }
  | null

const parseShippingAddress = (raw: string | Record<string, any> | null | undefined): ParsedShippingAddress => {
  if (raw === null || raw === undefined) return null

  // ✅ لو العمود من نوع jsonb، Supabase بيرجّعه أوتوماتيك كـ object جاهز
  //    (مش نص) — لازم نتعامل معاه مباشرة وميتحطش .trim() عليه
  if (typeof raw === 'object') {
    if (Object.keys(raw).length === 0) return null
    return { kind: 'structured', data: raw as SupabaseShippingAddress }
  }

  // من هنا وطالع، raw مضمون إنه string
  if (!raw.trim()) return null

  try {
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      return { kind: 'structured', data: parsed }
    }
    return { kind: 'plain', text: raw }
  } catch {
    // مش JSON صحيح → يبقى نص عادي قديم، اعرضه كما هو
    return { kind: 'plain', text: raw }
  }
}

export default function AdminOrdersPage() {
  // ================================================================
  // ✅ الطلبات بتيجي من Supabase مباشرة
  // ================================================================
  const [orders, setOrders] = useState<SupabaseOrder[]>([])
  const [loading, setLoading] = useState(true)

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all')
  const [selectedOrder, setSelectedOrder] = useState<SupabaseOrder | null>(null)
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false)
  const [isTrackingDialogOpen, setIsTrackingDialogOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

  // ================================================================
  // ✅ جلب الطلبات من Supabase
  // ================================================================
  const fetchOrders = async () => {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Failed to fetch orders:', error)
      toast.error('فشل تحميل الطلبات: ' + error.message)
      setLoading(false)
      return
    }

    setOrders(data || [])
    setLoading(false)
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  // ================================================================
  // Load tracking data from Supabase on mount
  // ================================================================
  const [trackingData, setTrackingData] = useState<Record<string, ShippingTracking>>({})

  useEffect(() => {
    const fetchTracking = async () => {
      const { data: trackingRows, error: trackingError } = await supabase
        .from('order_tracking')
        .select('*')

      if (trackingError) {
        console.error('Failed to fetch tracking:', trackingError)
        return
      }

      const { data: events, error: eventsError } = await supabase
        .from('tracking_events')
        .select('*')
        .order('event_date', { ascending: true })

      if (eventsError) {
        console.error('Failed to fetch tracking events:', eventsError)
        return
      }

      const mapped: Record<string, ShippingTracking> = {}
      for (const row of trackingRows || []) {
        const orderIdKey = String(row.order_id)
        mapped[orderIdKey] = {
          courierName: row.courier_name,
          trackingNumber: row.tracking_number,
          courierPhone: row.courier_phone,
          estimatedDelivery: row.estimated_delivery,
          events: (events || [])
            .filter(e => String(e.order_id) === orderIdKey)
            .map(e => ({
              id: String(e.id),
              status: e.status,
              description: e.description,
              completed: e.completed,
              date: e.event_date,
            })),
        }
      }
      setTrackingData(mapped)
    }

    fetchTracking()
  }, [])

  const [editingTracking, setEditingTracking] = useState<ShippingTracking>({
    courierName: '',
    trackingNumber: '',
    courierPhone: '',
    estimatedDelivery: '',
    events: DEFAULT_EVENTS.map(e => ({ ...e, id: generateId(), date: new Date().toISOString() })),
  })

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customer_email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(order.id).toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(price)

  const formatDate = (dateString: string) =>
    new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    }).format(new Date(dateString))

  // ================================================================
  // ✅ تحديث حالة الطلب — بدون updated_at لأن العمود مش موجود في الجدول
  // ================================================================
  const handleStatusChange = async (orderId: number, newStatus: OrderStatus) => {
    const { error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', orderId)

    if (error) {
      toast.error('فشل تحديث حالة الطلب: ' + error.message)
      return
    }

    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o))
    toast.success(`تم تحديث حالة الطلب إلى "${ORDER_STATUS_AR[newStatus]}"`)

    // ✅ نبلّغ العميل بالتحديث (Push + إيميل) من غير ما نوقف الواجهة
    // أو نفشل عملية التحديث لو الإشعار فشل لأي سبب
    supabase.auth.getSession().then(({ data: sessionData }) => {
      const accessToken = sessionData.session?.access_token
      if (!accessToken) return
      fetch('/api/orders/notify-status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ orderId }),
      }).catch(() => {})
    })
  }

  // ================================================================
  // ✅ طباعة تفاصيل الطلب — بتفتح نافذة منفصلة بتصميم بسيط
  //    وتشغّل نافذة الطباعة تلقائياً، عشان يتلزق على الطرد وقت الشحن
  // ================================================================
  const handlePrintOrder = (order: SupabaseOrder) => {
    const parsed = parseShippingAddress(order.shipping_address)

    const addressRows: string[] = []
    if (parsed?.kind === 'structured') {
      const d = parsed.data
      const name = d.fullName || order.customer_name
      if (name) addressRows.push(`<div class="row"><span class="label">الاسم</span><span class="value">${name}</span></div>`)

      if (d.street || d.buildingNumber || d.floor || d.landmark) {
        if (d.street) addressRows.push(`<div class="row"><span class="label">الشارع</span><span class="value">${d.street}</span></div>`)
        if (d.buildingNumber) addressRows.push(`<div class="row"><span class="label">اسم / رقم المبنى</span><span class="value">${d.buildingNumber}</span></div>`)
        if (d.floor) addressRows.push(`<div class="row"><span class="label">الطابق</span><span class="value">${d.floor}</span></div>`)
        if (d.landmark) addressRows.push(`<div class="row"><span class="label">أقرب معلم</span><span class="value">${d.landmark}</span></div>`)
      } else if (d.address) {
        addressRows.push(`<div class="row"><span class="label">العنوان</span><span class="value">${d.address}</span></div>`)
      }

      const gov = d.governorate || d.city
      if (gov) addressRows.push(`<div class="row"><span class="label">المحافظة</span><span class="value">${gov}</span></div>`)
      if (d.country) addressRows.push(`<div class="row"><span class="label">الدولة</span><span class="value">${d.country}</span></div>`)
      if (d.postalCode) addressRows.push(`<div class="row"><span class="label">الرمز البريدي</span><span class="value">${d.postalCode}</span></div>`)
      if (d.phone) addressRows.push(`<div class="row"><span class="label">رقم الهاتف</span><span class="value" dir="ltr">${d.phone}</span></div>`)
    } else if (parsed?.kind === 'plain') {
      addressRows.push(`<div class="row"><span class="value">${parsed.text}</span></div>`)
    } else {
      addressRows.push(`<div class="row"><span class="value">لا يوجد عنوان شحن مسجل لهذا الطلب</span></div>`)
    }

    const itemsRows = (order.items || []).map(item => `
      <tr>
        <td>${getItemTitle(item)}${item.selectedSize || item.selectedFrame ? `<br/><small>${[item.selectedSize && `المقاس: ${item.selectedSize}`, item.selectedFrame && `الإطار: ${item.selectedFrame}`].filter(Boolean).join(' • ')}</small>` : ''}</td>
        <td>${item.quantity}</td>
        <td>${formatPrice(item.price)}</td>
        <td>${formatPrice(item.price * item.quantity)}</td>
      </tr>
    `).join('')

    const paymentLabel = PAYMENT_METHOD_LABELS[order.payment_method] || order.payment_method

    const html = `
      <!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8" />
        <title>طلب #${String(order.id).slice(-8)}</title>
        <style>
          * { box-sizing: border-box; }
          body {
            font-family: Tahoma, 'Segoe UI', Arial, sans-serif;
            padding: 24px;
            color: #111;
            direction: rtl;
          }
          h1 { font-size: 22px; margin: 0 0 4px; }
          .muted { color: #666; font-size: 12px; margin-bottom: 24px; }
          .section { margin-bottom: 22px; }
          .section-title {
            font-size: 14px; font-weight: bold; margin-bottom: 8px;
            border-bottom: 2px solid #C9A84C; padding-bottom: 4px;
          }
          .row {
            display: flex; justify-content: space-between;
            padding: 5px 0; font-size: 13px; border-bottom: 1px dashed #eee;
          }
          .label { color: #666; }
          .value { font-weight: 600; }
          table { width: 100%; border-collapse: collapse; font-size: 13px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: center; }
          th { background: #f5f5f0; }
          .total { text-align: left; font-size: 17px; font-weight: bold; margin-top: 14px; }
          @media print {
            body { padding: 10mm; }
          }
        </style>
      </head>
      <body>
        <h1>طلب #${String(order.id).slice(-8)}</h1>
        <p class="muted">${formatDate(order.created_at)} — طريقة الدفع: ${paymentLabel}</p>

        <div class="section">
          <div class="section-title">معلومات العميل</div>
          <div class="row"><span class="label">الاسم</span><span class="value">${order.customer_name}</span></div>
          <div class="row"><span class="label">البريد الإلكتروني</span><span class="value" dir="ltr">${order.customer_email}</span></div>
        </div>

        <div class="section">
          <div class="section-title">عنوان الشحن</div>
          ${addressRows.join('')}
        </div>

        <div class="section">
          <div class="section-title">المنتجات</div>
          <table>
            <thead>
              <tr><th>المنتج</th><th>الكمية</th><th>السعر</th><th>الإجمالي</th></tr>
            </thead>
            <tbody>
              ${itemsRows}
            </tbody>
          </table>
          <p class="total">الإجمالي الكلي: ${formatPrice(order.total_amount)}</p>
        </div>
      </body>
      </html>
    `

    const printWindow = window.open('', '_blank', 'width=800,height=900')
    if (!printWindow) {
      toast.error('يرجى السماح بالنوافذ المنبثقة (Pop-ups) لطباعة الطلب')
      return
    }
    printWindow.document.write(html)
    printWindow.document.close()
    printWindow.focus()
    setTimeout(() => {
      printWindow.print()
    }, 300)
  }

  const openOrderDetails = (order: SupabaseOrder) => {
    setSelectedOrder(order)
    setIsDetailDialogOpen(true)
  }

  const openTrackingDialog = (order: SupabaseOrder) => {
    setSelectedOrder(order)
    const existing = trackingData[String(order.id)]
    if (existing) {
      setEditingTracking({ ...existing })
    } else {
      setEditingTracking({
        courierName: '',
        trackingNumber: '',
        courierPhone: '',
        estimatedDelivery: '',
        events: DEFAULT_EVENTS.map(e => ({ ...e, id: generateId(), date: new Date().toISOString() })),
      })
    }
    setIsTrackingDialogOpen(true)
  }

  // ================================================================
  // Save tracking to Supabase
  // 1. Upsert into order_tracking
  // 2. Delete old events then insert new ones
  // ================================================================
  const saveTracking = async () => {
    if (!selectedOrder) return
    setIsSaving(true)

    try {
      // 1. Upsert the main tracking row
      const { error: upsertError } = await supabase
        .from('order_tracking')
        .upsert({
          order_id: selectedOrder.id,
          courier_name: editingTracking.courierName,
          tracking_number: editingTracking.trackingNumber,
          courier_phone: editingTracking.courierPhone,
          estimated_delivery: editingTracking.estimatedDelivery,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'order_id' })

      if (upsertError) throw upsertError

      // 2. Delete old events for this order
      const { error: deleteError } = await supabase
        .from('tracking_events')
        .delete()
        .eq('order_id', selectedOrder.id)

      if (deleteError) throw deleteError

      // 3. Insert new events
      const eventsToInsert = editingTracking.events.map(e => ({
        order_id: selectedOrder.id,
        status: e.status,
        description: e.description || '',
        completed: e.completed,
        event_date: e.date,
      }))

      const { error: insertError } = await supabase
        .from('tracking_events')
        .insert(eventsToInsert)

      if (insertError) throw insertError

      // 4. Update local state
      setTrackingData(prev => ({ ...prev, [String(selectedOrder.id)]: editingTracking }))
      toast.success('تم حفظ تفاصيل الشحن بنجاح ✅')
      setIsTrackingDialogOpen(false)

    } catch (error: any) {
      console.error('Failed to save tracking:', error)
      toast.error(`فشل الحفظ: ${error.message}`)
    } finally {
      setIsSaving(false)
    }
  }

  const updateEvent = (eventId: string, updates: Partial<ShippingEvent>) => {
    setEditingTracking(prev => ({
      ...prev,
      events: prev.events.map(e => e.id === eventId ? { ...e, ...updates } : e),
    }))
  }

  const toggleEventCompleted = (eventId: string) => {
    setEditingTracking(prev => ({
      ...prev,
      events: prev.events.map(e =>
        e.id === eventId ? { ...e, completed: !e.completed, date: new Date().toISOString() } : e
      ),
    }))
  }

  const addCustomEvent = () => {
    setEditingTracking(prev => ({
      ...prev,
      events: [...prev.events, {
        id: generateId(),
        status: 'حدث جديد',
        description: '',
        date: new Date().toISOString(),
        completed: false,
      }],
    }))
  }

  const removeEvent = (eventId: string) => {
    setEditingTracking(prev => ({
      ...prev,
      events: prev.events.filter(e => e.id !== eventId),
    }))
  }

  const statusOptions: { value: OrderStatus; label: string }[] = [
    { value: 'pending', label: ORDER_STATUS_AR.pending },
    { value: 'processing', label: ORDER_STATUS_AR.processing },
    { value: 'shipped', label: ORDER_STATUS_AR.shipped },
    { value: 'delivered', label: ORDER_STATUS_AR.delivered },
    { value: 'cancelled', label: ORDER_STATUS_AR.cancelled },
  ]

  // عنوان الشحن المفكوك بتاع الأوردر المختار حالياً
  const selectedShippingAddress = selectedOrder ? parseShippingAddress(selectedOrder.shipping_address) : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-serif">إدارة الطلبات</h1>
        <p className="text-muted-foreground">{orders.length} طلب إجمالي</p>
      </div>

      {/* Filters */}
      <Card className="border-primary/10">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="ابحث بالاسم أو البريد أو رقم الطلب..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as OrderStatus | 'all')}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="فلترة حسب الحالة" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">جميع الحالات</SelectItem>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Card className="border-primary/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-primary" />
            قائمة الطلبات
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center py-8 text-muted-foreground">جاري تحميل الطلبات...</p>
          ) : orders.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingCart className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
              <p className="text-lg font-medium mb-2">لا توجد طلبات بعد</p>
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>رقم الطلب</TableHead>
                    <TableHead>العميل</TableHead>
                    <TableHead>المنتجات</TableHead>
                    <TableHead>المبلغ</TableHead>
                    <TableHead>التاريخ</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead className="w-32">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        لا توجد طلبات تطابق البحث
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredOrders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-mono text-sm">
                          <div className="flex items-center gap-2">
                            #{String(order.id).slice(-8)}
                            {trackingData[String(order.id)] && (
                              <Badge variant="outline" className="text-xs text-green-600 border-green-600">
                                📦 شحن
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{order.customer_name}</p>
                            <p className="text-sm text-muted-foreground" dir="ltr">{order.customer_email}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="flex -space-x-2 rtl:space-x-reverse">
                              {(order.items || []).slice(0, 3).map((item, index) => (
                                <div key={index} className="relative w-8 h-8 rounded-full overflow-hidden border-2 border-background bg-muted">
                                  <Image src={getItemImage(item)} alt={getItemTitle(item)} fill className="object-cover" unoptimized />
                                </div>
                              ))}
                            </div>
                            <span className="text-sm text-muted-foreground">{(order.items || []).length} منتج</span>
                          </div>
                        </TableCell>
                        <TableCell className="font-bold">{formatPrice(order.total_amount)}</TableCell>
                        <TableCell className="text-sm">{formatDate(order.created_at)}</TableCell>
                        <TableCell>
                          <Select value={order.status} onValueChange={(value) => handleStatusChange(order.id, value as OrderStatus)}>
                            <SelectTrigger className="w-40">
                              <SelectValue>
                                <Badge className={ORDER_STATUS_COLORS[order.status]}>{ORDER_STATUS_AR[order.status]}</Badge>
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              {statusOptions.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                  <Badge className={ORDER_STATUS_COLORS[option.value]}>{option.label}</Badge>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => openOrderDetails(order)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openTrackingDialog(order)}
                              className="text-primary hover:text-primary"
                              title="تفاصيل الشحن"
                            >
                              <Truck className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handlePrintOrder(order)}
                              className="text-primary hover:text-primary"
                              title="طباعة الطلب"
                            >
                              <Printer className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Order Details Dialog */}
      <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-primary" />
              تفاصيل الطلب
            </DialogTitle>
            <DialogDescription>رقم الطلب: #{selectedOrder ? String(selectedOrder.id).slice(-8) : ''}</DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">حالة الطلب</span>
                <Badge className={ORDER_STATUS_COLORS[selectedOrder.status]}>
                  {ORDER_STATUS_AR[selectedOrder.status]}
                </Badge>
              </div>

              <Separator />

              <div>
                <h3 className="font-medium mb-3 flex items-center gap-2">
                  <User className="h-4 w-4" />معلومات العميل
                </h3>
                <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                  <p className="font-medium">{selectedOrder.customer_name}</p>
                  <p className="text-sm text-muted-foreground" dir="ltr">{selectedOrder.customer_email}</p>
                </div>
              </div>

              <div>
                <h3 className="font-medium mb-3 flex items-center gap-2">
                  <MapPin className="h-4 w-4" />عنوان الشحن
                </h3>
                <div className="bg-muted/50 rounded-lg p-4 space-y-3 text-sm">
                  {selectedShippingAddress?.kind === 'structured' ? (
                    <>
                      {(selectedShippingAddress.data.fullName || selectedOrder.customer_name) && (
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">الاسم</p>
                          <p className="font-medium">
                            {selectedShippingAddress.data.fullName || selectedOrder.customer_name}
                          </p>
                        </div>
                      )}

                      {/* ✅ الشكل الجديد: عنوان مفصّل — كل حقل في سطر لوحده */}
                      {(selectedShippingAddress.data.street ||
                        selectedShippingAddress.data.buildingNumber ||
                        selectedShippingAddress.data.floor ||
                        selectedShippingAddress.data.landmark) ? (
                        <>
                          {selectedShippingAddress.data.street && (
                            <div>
                              <p className="text-xs text-muted-foreground mb-0.5">الشارع</p>
                              <p>{selectedShippingAddress.data.street}</p>
                            </div>
                          )}
                          {selectedShippingAddress.data.buildingNumber && (
                            <div>
                              <p className="text-xs text-muted-foreground mb-0.5">اسم / رقم المبنى</p>
                              <p>{selectedShippingAddress.data.buildingNumber}</p>
                            </div>
                          )}
                          {selectedShippingAddress.data.floor && (
                            <div>
                              <p className="text-xs text-muted-foreground mb-0.5">الطابق</p>
                              <p>{selectedShippingAddress.data.floor}</p>
                            </div>
                          )}
                          {selectedShippingAddress.data.landmark && (
                            <div>
                              <p className="text-xs text-muted-foreground mb-0.5">أقرب معلم</p>
                              <p>{selectedShippingAddress.data.landmark}</p>
                            </div>
                          )}
                        </>
                      ) : selectedShippingAddress.data.address ? (
                        // الشكل القديم: نص عنوان واحد
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">العنوان</p>
                          <p>{selectedShippingAddress.data.address}</p>
                        </div>
                      ) : null}

                      {(selectedShippingAddress.data.governorate || selectedShippingAddress.data.city) && (
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">المحافظة</p>
                          <p>{selectedShippingAddress.data.governorate || selectedShippingAddress.data.city}</p>
                        </div>
                      )}

                      {selectedShippingAddress.data.country && (
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">الدولة</p>
                          <p>{selectedShippingAddress.data.country}</p>
                        </div>
                      )}

                      {selectedShippingAddress.data.postalCode && (
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">الرمز البريدي</p>
                          <p>{selectedShippingAddress.data.postalCode}</p>
                        </div>
                      )}

                      {selectedShippingAddress.data.phone && (
                        <div>
                          <p className="text-xs text-muted-foreground mb-0.5">رقم الهاتف</p>
                          <p className="flex items-center gap-2">
                            <Phone className="h-3 w-3" />
                            <span dir="ltr">{selectedShippingAddress.data.phone}</span>
                          </p>
                        </div>
                      )}
                    </>
                  ) : selectedShippingAddress?.kind === 'plain' ? (
                    // ✅ عنوان قديم متخزن كنص عادي (مش JSON) — اعرضه كما هو بدل رسالة الخطأ
                    <p className="whitespace-pre-line">{selectedShippingAddress.text}</p>
                  ) : (
                    <p className="text-muted-foreground">لا يوجد عنوان شحن مسجل لهذا الطلب</p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="font-medium mb-3 flex items-center gap-2">
                  <Package className="h-4 w-4" />المنتجات ({(selectedOrder.items || []).length})
                </h3>
                <div className="space-y-3">
                  {(selectedOrder.items || []).map((item, index) => (
                    <div key={index} className="flex items-center gap-4 bg-muted/50 rounded-lg p-3">
                      <div className="relative w-16 h-16 rounded-md overflow-hidden flex-shrink-0 bg-muted">
                        <Image src={getItemImage(item)} alt={getItemTitle(item)} fill className="object-cover" unoptimized />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{getItemTitle(item)}</p>
                        <p className="text-sm text-muted-foreground">{item.quantity} × {formatPrice(item.price)}</p>
                        {(item.selectedSize || item.selectedFrame) && (
                          <p className="text-xs text-primary">
                            {[item.selectedSize && `المقاس: ${item.selectedSize}`, item.selectedFrame && `الإطار: ${item.selectedFrame}`].filter(Boolean).join(' • ')}
                          </p>
                        )}
                      </div>
                      <p className="font-bold">{formatPrice(item.price * item.quantity)}</p>
                    </div>
                  ))}
                </div>
              </div>

              <Separator />

              <div className="flex justify-between text-lg font-bold">
                <span>الإجمالي</span>
                <span className="text-primary">{formatPrice(selectedOrder.total_amount)}</span>
              </div>

              {trackingData[String(selectedOrder.id)] && (
                <>
                  <Separator />
                  <div>
                    <h3 className="font-medium mb-3 flex items-center gap-2">
                      <Truck className="h-4 w-4 text-primary" />تفاصيل الشحن
                    </h3>
                    <div className="bg-muted/50 rounded-lg p-4 space-y-2 text-sm">
                      {trackingData[String(selectedOrder.id)].courierName && (
                        <p><span className="text-muted-foreground">شركة الشحن: </span>{trackingData[String(selectedOrder.id)].courierName}</p>
                      )}
                      {trackingData[String(selectedOrder.id)].trackingNumber && (
                        <p><span className="text-muted-foreground">رقم التتبع: </span><span dir="ltr" className="font-mono">{trackingData[String(selectedOrder.id)].trackingNumber}</span></p>
                      )}
                      {trackingData[String(selectedOrder.id)].courierPhone && (
                        <p><span className="text-muted-foreground">رقم المندوب: </span><span dir="ltr">{trackingData[String(selectedOrder.id)].courierPhone}</span></p>
                      )}
                      {trackingData[String(selectedOrder.id)].estimatedDelivery && (
                        <p><span className="text-muted-foreground">موعد التسليم: </span>{trackingData[String(selectedOrder.id)].estimatedDelivery}</p>
                      )}
                    </div>
                  </div>
                </>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  className="flex-1 gap-2"
                  variant="outline"
                  onClick={() => { setIsDetailDialogOpen(false); openTrackingDialog(selectedOrder) }}
                >
                  <Truck className="h-4 w-4" />
                  {trackingData[String(selectedOrder.id)] ? 'تعديل تفاصيل الشحن' : 'إضافة تفاصيل الشحن'}
                </Button>
                <Button
                  className="flex-1 gap-2"
                  onClick={() => handlePrintOrder(selectedOrder)}
                >
                  <Printer className="h-4 w-4" />
                  طباعة الطلب
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Tracking Dialog */}
      <Dialog open={isTrackingDialogOpen} onOpenChange={setIsTrackingDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-primary" />
              تفاصيل الشحن — #{selectedOrder ? String(selectedOrder.id).slice(-8) : ''}
            </DialogTitle>
            <DialogDescription>
              أضف تفاصيل الشحن وحدّث خطوات التتبع — العميل سيشوفها في حسابه
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>شركة الشحن</Label>
                <Input
                  value={editingTracking.courierName}
                  onChange={(e) => setEditingTracking(prev => ({ ...prev, courierName: e.target.value }))}
                  placeholder="بوسطة، أرامكس، DHL..."
                />
              </div>
              <div className="space-y-2">
                <Label>رقم التتبع</Label>
                <Input
                  value={editingTracking.trackingNumber}
                  onChange={(e) => setEditingTracking(prev => ({ ...prev, trackingNumber: e.target.value }))}
                  placeholder="4114344978"
                  dir="ltr"
                  className="text-left font-mono"
                />
              </div>
              <div className="space-y-2">
                <Label>رقم المندوب</Label>
                <Input
                  value={editingTracking.courierPhone}
                  onChange={(e) => setEditingTracking(prev => ({ ...prev, courierPhone: e.target.value }))}
                  placeholder="01xxxxxxxxx"
                  dir="ltr"
                  className="text-left"
                />
              </div>
              <div className="space-y-2">
                <Label>موعد التسليم المتوقع</Label>
                <Input
                  value={editingTracking.estimatedDelivery}
                  onChange={(e) => setEditingTracking(prev => ({ ...prev, estimatedDelivery: e.target.value }))}
                  placeholder="الإثنين، 15 يونيو"
                />
              </div>
            </div>

            <Separator />

            <div>
              <div className="flex items-center justify-between mb-4">
                <Label className="text-base font-semibold">خطوات التتبع</Label>
                <Button variant="outline" size="sm" onClick={addCustomEvent} className="gap-2">
                  <Plus className="h-4 w-4" />
                  إضافة خطوة
                </Button>
              </div>

              <div className="space-y-3">
                {editingTracking.events.map((event, index) => (
                  <div
                    key={event.id}
                    className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                      event.completed ? 'border-green-200 bg-green-50 dark:bg-green-950/20' : 'border-border bg-muted/30'
                    }`}
                  >
                    <div className="flex flex-col items-center gap-1 mt-1">
                      <button onClick={() => toggleEventCompleted(event.id)}>
                        {event.completed
                          ? <CheckCircle2 className="h-5 w-5 text-green-600" />
                          : <Circle className="h-5 w-5 text-muted-foreground" />
                        }
                      </button>
                      {index < editingTracking.events.length - 1 && (
                        <div className={`w-0.5 h-4 ${event.completed ? 'bg-green-400' : 'bg-border'}`} />
                      )}
                    </div>

                    <div className="flex-1 space-y-2">
                      <Input
                        value={event.status}
                        onChange={(e) => updateEvent(event.id, { status: e.target.value })}
                        className="h-8 text-sm font-medium"
                        placeholder="اسم الخطوة"
                      />
                      <Input
                        value={event.description || ''}
                        onChange={(e) => updateEvent(event.id, { description: e.target.value })}
                        className="h-7 text-xs"
                        placeholder="وصف اختياري..."
                      />
                      {event.completed && (
                        <p className="text-xs text-green-600">
                          ✓ {new Date(event.date).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })}
                        </p>
                      )}
                    </div>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      onClick={() => removeEvent(event.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <Button onClick={saveTracking} disabled={isSaving} className="w-full gap-2">
              <Truck className="h-4 w-4" />
              {isSaving ? 'جاري الحفظ...' : 'حفظ تفاصيل الشحن'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
