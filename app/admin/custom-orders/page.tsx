'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
  Search, Palette, Eye, Phone, User, FileText, Download,
  CheckCircle2, XCircle, MessageCircle, Send,
} from 'lucide-react'
import { toast } from 'sonner'

// ================================================================
// حالات طلب اللوحة الخاصة
// ================================================================
// ✅ ضفنا accepted/rejected عشان العميل والأدمن يعرفوا الطلب اتقبل ولا لا
type CustomOrderStatus = 'pending' | 'accepted' | 'rejected' | 'in_progress' | 'completed' | 'cancelled'

const CUSTOM_ORDER_STATUS_AR: Record<CustomOrderStatus, string> = {
  pending: 'قيد المراجعة',
  accepted: 'تم القبول',
  rejected: 'مرفوض',
  in_progress: 'جاري التنفيذ',
  completed: 'تم التنفيذ',
  cancelled: 'ملغي',
}

const CUSTOM_ORDER_STATUS_COLORS: Record<CustomOrderStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100',
  accepted: 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100',
  rejected: 'bg-red-100 text-red-800 hover:bg-red-100',
  in_progress: 'bg-purple-100 text-purple-800 hover:bg-purple-100',
  completed: 'bg-green-100 text-green-800 hover:bg-green-100',
  cancelled: 'bg-gray-100 text-gray-800 hover:bg-gray-100',
}

// ================================================================
// ✅ helpers لروابط التواصل — بنحول الرقم المصري المحلي (01xxxxxxxxx)
//    لصيغة دولية (20xxxxxxxxxx) عشان واتساب/تلجرام يفتحوا صحيح.
//    ملاحظة مهمة: مفيش طريقة مجانية موثوقة نتحقق بيها برمجيًا إن الرقم
//    فعليًا مسجل على واتساب أو تلجرام من غير API مدفوع من نفس الشركات،
//    فالحل العملي إننا نعرض 3 أزرار (واتساب + تلجرام + مكالمة) مع بعض
//    وخلي العميل/الأدمن يستخدم اللي يناسبه.
// ================================================================
const toInternationalEgyptNumber = (phone: string) => {
  const digitsOnly = phone.replace(/\D/g, '')
  if (digitsOnly.startsWith('20')) return digitsOnly
  if (digitsOnly.startsWith('0')) return `20${digitsOnly.slice(1)}`
  return digitsOnly
}

const getWhatsAppLink = (phone: string) => `https://wa.me/${toInternationalEgyptNumber(phone)}`
const getTelegramLink = (phone: string) => `https://t.me/+${toInternationalEgyptNumber(phone)}`
const getCallLink = (phone: string) => `tel:${phone}`

type CustomOrder = {
  id: number
  user_id: string
  customer_name: string
  customer_phone: string
  description: string
  reference_image_url: string | null
  status: CustomOrderStatus
  created_at: string
}

export default function AdminCustomOrdersPage() {
  const [orders, setOrders] = useState<CustomOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<CustomOrderStatus | 'all'>('all')
  const [selectedOrder, setSelectedOrder] = useState<CustomOrder | null>(null)
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false)

  const fetchOrders = async () => {
    const { data, error } = await supabase
      .from('custom_orders')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Failed to fetch custom orders:', error)
      toast.error('فشل تحميل طلبات اللوحات الخاصة: ' + error.message)
      setLoading(false)
      return
    }

    setOrders(data || [])
    setLoading(false)
  }

  useEffect(() => {
    fetchOrders()

    // ✅ realtime subscribe على أي طلب جديد
    const channel = supabase
      .channel('custom_orders_admin_changes')
      .on(
        'postgres_changes' as any,
        { event: '*', schema: 'public', table: 'custom_orders' },
        () => {
          fetchOrders()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customer_phone?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(order.id).toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const formatDate = (dateString: string) =>
    new Intl.DateTimeFormat('ar-EG', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    }).format(new Date(dateString))

  const handleStatusChange = async (orderId: number, newStatus: CustomOrderStatus) => {
    const { error } = await supabase
      .from('custom_orders')
      .update({ status: newStatus })
      .eq('id', orderId)

    if (error) {
      toast.error('فشل تحديث حالة الطلب: ' + error.message)
      return
    }

    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o))
    toast.success(`تم تحديث حالة الطلب إلى "${CUSTOM_ORDER_STATUS_AR[newStatus]}"`)
  }

  const openOrderDetails = (order: CustomOrder) => {
    setSelectedOrder(order)
    setIsDetailDialogOpen(true)
  }

  // ✅ تحميل الصورة المرجعية على الجهاز (بدل ما تفتح في تاب جديد بس)
  const handleDownloadImage = async (url: string, orderId: number) => {
    try {
      const response = await fetch(url)
      const blob = await response.blob()
      const blobUrl = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = blobUrl
      const ext = url.split('.').pop()?.split('?')[0] || 'jpg'
      link.download = `custom-order-${orderId}-reference.${ext}`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(blobUrl)
    } catch (error) {
      console.error('Failed to download image:', error)
      toast.error('فشل تحميل الصورة')
    }
  }

  const statusOptions: { value: CustomOrderStatus; label: string }[] = [
    { value: 'pending', label: CUSTOM_ORDER_STATUS_AR.pending },
    { value: 'accepted', label: CUSTOM_ORDER_STATUS_AR.accepted },
    { value: 'rejected', label: CUSTOM_ORDER_STATUS_AR.rejected },
    { value: 'in_progress', label: CUSTOM_ORDER_STATUS_AR.in_progress },
    { value: 'completed', label: CUSTOM_ORDER_STATUS_AR.completed },
    { value: 'cancelled', label: CUSTOM_ORDER_STATUS_AR.cancelled },
  ]

  // ✅ زراير القبول/الرفض السريعة — بتظهر بس لما الطلب لسه "قيد المراجعة"
  const handleQuickAccept = (orderId: number) => handleStatusChange(orderId, 'accepted')
  const handleQuickReject = (orderId: number) => handleStatusChange(orderId, 'rejected')

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-serif">طلبات اللوحات الخاصة</h1>
        <p className="text-muted-foreground">{orders.length} طلب إجمالي</p>
      </div>

      {/* Filters */}
      <Card className="border-primary/10">
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="ابحث بالاسم أو رقم التليفون أو رقم الطلب..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as CustomOrderStatus | 'all')}>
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
            <Palette className="h-5 w-5 text-primary" />
            قائمة الطلبات
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center py-8 text-muted-foreground">جاري تحميل الطلبات...</p>
          ) : orders.length === 0 ? (
            <div className="text-center py-12">
              <Palette className="h-16 w-16 text-muted-foreground/50 mx-auto mb-4" />
              <p className="text-lg font-medium mb-2">لا توجد طلبات لوحات خاصة بعد</p>
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>رقم الطلب</TableHead>
                    <TableHead>العميل</TableHead>
                    <TableHead>الصورة المرجعية</TableHead>
                    <TableHead>الوصف</TableHead>
                    <TableHead>التاريخ</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead className="w-20">الإجراءات</TableHead>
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
                          #{String(order.id).slice(-8)}
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{order.customer_name}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <p className="text-sm text-muted-foreground" dir="ltr">{order.customer_phone}</p>
                              <a
                                href={getWhatsAppLink(order.customer_phone)}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="واتساب"
                                className="text-green-600 hover:text-green-700"
                              >
                                <MessageCircle className="h-4 w-4" />
                              </a>
                              <a
                                href={getTelegramLink(order.customer_phone)}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="تلجرام"
                                className="text-blue-500 hover:text-blue-600"
                              >
                                <Send className="h-4 w-4" />
                              </a>
                              <a
                                href={getCallLink(order.customer_phone)}
                                title="مكالمة"
                                className="text-muted-foreground hover:text-primary"
                              >
                                <Phone className="h-4 w-4" />
                              </a>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {order.reference_image_url ? (
                            <div className="relative w-12 h-12 rounded-md overflow-hidden border">
                              <Image src={order.reference_image_url} alt="صورة مرجعية" fill className="object-cover" />
                            </div>
                          ) : (
                            <span className="text-sm text-muted-foreground">—</span>
                          )}
                        </TableCell>
                        <TableCell className="max-w-xs">
                          <p className="text-sm truncate">{order.description}</p>
                        </TableCell>
                        <TableCell className="text-sm">{formatDate(order.created_at)}</TableCell>
                        <TableCell>
                          <Select value={order.status} onValueChange={(value) => handleStatusChange(order.id, value as CustomOrderStatus)}>
                            <SelectTrigger className="w-40">
                              <SelectValue>
                                <Badge className={CUSTOM_ORDER_STATUS_COLORS[order.status]}>{CUSTOM_ORDER_STATUS_AR[order.status]}</Badge>
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              {statusOptions.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                  <Badge className={CUSTOM_ORDER_STATUS_COLORS[option.value]}>{option.label}</Badge>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            {order.status === 'pending' && (
                              <>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleQuickAccept(order.id)}
                                  className="text-emerald-600 hover:text-emerald-700"
                                  title="قبول الطلب"
                                >
                                  <CheckCircle2 className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleQuickReject(order.id)}
                                  className="text-red-500 hover:text-red-600"
                                  title="رفض الطلب"
                                >
                                  <XCircle className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                            <Button variant="ghost" size="icon" onClick={() => openOrderDetails(order)}>
                              <Eye className="h-4 w-4" />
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
              <Palette className="h-5 w-5 text-primary" />
              تفاصيل طلب اللوحة الخاصة
            </DialogTitle>
            <DialogDescription>رقم الطلب: #{selectedOrder ? String(selectedOrder.id).slice(-8) : ''}</DialogDescription>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">حالة الطلب</span>
                <Badge className={CUSTOM_ORDER_STATUS_COLORS[selectedOrder.status]}>
                  {CUSTOM_ORDER_STATUS_AR[selectedOrder.status]}
                </Badge>
              </div>

              {/* ✅ قبول/رفض سريع من نفس الديالوج لو الطلب لسه قيد المراجعة */}
              {selectedOrder.status === 'pending' && (
                <div className="flex gap-2">
                  <Button
                    className="flex-1 gap-2 bg-emerald-600 hover:bg-emerald-700"
                    onClick={() => { handleQuickAccept(selectedOrder.id); setSelectedOrder({ ...selectedOrder, status: 'accepted' }) }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    قبول الطلب
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 gap-2 text-red-600 border-red-200 hover:bg-red-50"
                    onClick={() => { handleQuickReject(selectedOrder.id); setSelectedOrder({ ...selectedOrder, status: 'rejected' }) }}
                  >
                    <XCircle className="h-4 w-4" />
                    رفض الطلب
                  </Button>
                </div>
              )}

              <Separator />

              <div>
                <h3 className="font-medium mb-3 flex items-center gap-2">
                  <User className="h-4 w-4" />معلومات العميل
                </h3>
                <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                  <p className="font-medium">{selectedOrder.customer_name}</p>
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Phone className="h-3 w-3" />
                    <span dir="ltr">{selectedOrder.customer_phone}</span>
                  </p>
                  <div className="flex items-center gap-2">
                    <a href={getWhatsAppLink(selectedOrder.customer_phone)} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" size="sm" className="gap-1.5 text-green-700 border-green-200 hover:bg-green-50">
                        <MessageCircle className="h-3.5 w-3.5" /> واتساب
                      </Button>
                    </a>
                    <a href={getTelegramLink(selectedOrder.customer_phone)} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" size="sm" className="gap-1.5 text-blue-700 border-blue-200 hover:bg-blue-50">
                        <Send className="h-3.5 w-3.5" /> تلجرام
                      </Button>
                    </a>
                    <a href={getCallLink(selectedOrder.customer_phone)}>
                      <Button variant="outline" size="sm" className="gap-1.5">
                        <Phone className="h-3.5 w-3.5" /> اتصال
                      </Button>
                    </a>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-medium mb-3 flex items-center gap-2">
                  <FileText className="h-4 w-4" />وصف اللوحة المطلوبة
                </h3>
                <div className="bg-muted/50 rounded-lg p-4 text-sm whitespace-pre-line">
                  {selectedOrder.description}
                </div>
              </div>

              {selectedOrder.reference_image_url && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium">الصورة المرجعية</h3>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2"
                      onClick={() => handleDownloadImage(selectedOrder.reference_image_url as string, selectedOrder.id)}
                    >
                      <Download className="h-4 w-4" />
                      تحميل الصورة
                    </Button>
                  </div>
                  <div className="relative w-full h-72 rounded-lg overflow-hidden border">
                    <Image
                      src={selectedOrder.reference_image_url}
                      alt="صورة مرجعية"
                      fill
                      className="object-contain bg-muted/30"
                    />
                  </div>
                </div>
              )}

              <p className="text-xs text-muted-foreground text-center">
                تم استلام الطلب في {formatDate(selectedOrder.created_at)}
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
