'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Plus, Pencil, Trash2, Search, Tag, Copy, Check, TrendingUp, Users, Percent, Banknote } from 'lucide-react'
import { toast } from 'sonner'

// ================================================================
// Types
// ================================================================
type PromoCode = {
  id: string
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  min_order_amount: number
  max_uses: number | null
  used_count: number
  expires_at: string | null
  is_active: boolean
  created_at: string
}

type PromoFormData = {
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: string
  min_order_amount: string
  max_uses: string
  expires_at: string
  is_active: boolean
}

const initialForm: PromoFormData = {
  code: '',
  discount_type: 'percentage',
  discount_value: '',
  min_order_amount: '0',
  max_uses: '',
  expires_at: '',
  is_active: true,
}

// ================================================================
// Helper: توليد كود عشوائي
// ================================================================
const generateCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

// ================================================================
// PromoForm — نموذج الإضافة / التعديل
// ================================================================
const PromoForm = ({
  formData,
  setFormData,
  onSubmit,
  submitLabel,
}: {
  formData: PromoFormData
  setFormData: (d: PromoFormData) => void
  onSubmit: () => void
  submitLabel: string
}) => {
  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(price)

  // معاينة الخصم
  const previewDiscount = () => {
    const val = parseFloat(formData.discount_value)
    if (!val) return null
    if (formData.discount_type === 'percentage') return `خصم ${val}% على الطلب`
    return `خصم ${formatPrice(val)} ثابت`
  }

  return (
    <div className="space-y-5 py-2 max-h-[70vh] overflow-y-auto pr-1">

      {/* كود الكوبون */}
      <div className="space-y-2">
        <Label className="font-semibold">كود الكوبون *</Label>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setFormData({ ...formData, code: generateCode() })}
            className="shrink-0"
          >
            توليد تلقائي
          </Button>
          <Input
            value={formData.code}
            onChange={e => setFormData({ ...formData, code: e.target.value.toUpperCase().replace(/\s/g, '') })}
            placeholder="مثال: OPAL20"
            dir="ltr"
            className="text-left font-mono tracking-widest text-lg font-bold"
          />
        </div>
        <p className="text-xs text-muted-foreground">الكود يجب أن يكون بالأحرف الإنجليزية الكبيرة والأرقام فقط</p>
      </div>

      {/* نوع الخصم */}
      <div className="space-y-3">
        <Label className="font-semibold">نوع الخصم *</Label>
        <RadioGroup
          value={formData.discount_type}
          onValueChange={v => setFormData({ ...formData, discount_type: v as 'percentage' | 'fixed' })}
          className="grid grid-cols-2 gap-3"
        >
          <Label
            className={`flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all ${
              formData.discount_type === 'percentage' ? 'border-primary bg-primary/5' : 'border-border'
            }`}
          >
            <RadioGroupItem value="percentage" />
            <div>
              <div className="flex items-center gap-2 font-semibold">
                <Percent className="h-4 w-4 text-primary" /> نسبة مئوية
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">مثال: خصم 20%</p>
            </div>
          </Label>
          <Label
            className={`flex items-center gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all ${
              formData.discount_type === 'fixed' ? 'border-primary bg-primary/5' : 'border-border'
            }`}
          >
            <RadioGroupItem value="fixed" />
            <div>
              <div className="flex items-center gap-2 font-semibold">
                <Banknote className="h-4 w-4 text-primary" /> مبلغ ثابت
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">مثال: خصم 50 ج.م</p>
            </div>
          </Label>
        </RadioGroup>
      </div>

      {/* قيمة الخصم */}
      <div className="space-y-2">
        <Label className="font-semibold">
          قيمة الخصم * {formData.discount_type === 'percentage' ? '(%)' : '(ج.م)'}
        </Label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-mono">
            {formData.discount_type === 'percentage' ? '%' : 'ج.م'}
          </span>
          <Input
            type="number"
            value={formData.discount_value}
            onChange={e => setFormData({ ...formData, discount_value: e.target.value })}
            placeholder={formData.discount_type === 'percentage' ? 'مثال: 20' : 'مثال: 50'}
            dir="ltr"
            className="text-left pl-10"
            min="0"
            max={formData.discount_type === 'percentage' ? '100' : undefined}
          />
        </div>
        {previewDiscount() && (
          <div className="flex items-center gap-2 p-2 bg-primary/5 rounded-lg border border-primary/20">
            <Tag className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-primary">{previewDiscount()}</span>
          </div>
        )}
      </div>

      {/* الحد الأدنى للطلب */}
      <div className="space-y-2">
        <Label className="font-semibold">الحد الأدنى للطلب (ج.م)</Label>
        <Input
          type="number"
          value={formData.min_order_amount}
          onChange={e => setFormData({ ...formData, min_order_amount: e.target.value })}
          placeholder="0"
          dir="ltr"
          className="text-left"
          min="0"
        />
        <p className="text-xs text-muted-foreground">
          اتركها 0 لو عاوز الكوبون يشتغل على أي مبلغ
        </p>
      </div>

      {/* الحد الأقصى للاستخدام */}
      <div className="space-y-2">
        <Label className="font-semibold">الحد الأقصى للاستخدام</Label>
        <Input
          type="number"
          value={formData.max_uses}
          onChange={e => setFormData({ ...formData, max_uses: e.target.value })}
          placeholder="اتركه فاضي = غير محدود"
          dir="ltr"
          className="text-left"
          min="1"
        />
        <p className="text-xs text-muted-foreground">فاضي = يُستخدم بدون حد</p>
      </div>

      {/* تاريخ الانتهاء */}
      <div className="space-y-2">
        <Label className="font-semibold">تاريخ انتهاء الصلاحية</Label>
        <Input
          type="datetime-local"
          value={formData.expires_at}
          onChange={e => setFormData({ ...formData, expires_at: e.target.value })}
          dir="ltr"
          className="text-left"
        />
        <p className="text-xs text-muted-foreground">اتركه فاضي = لا تنتهي صلاحيته</p>
      </div>

      {/* مفعّل */}
      <div className="flex items-center justify-between p-3 bg-muted/40 rounded-lg border">
        <div>
          <p className="font-semibold text-sm">تفعيل الكوبون</p>
          <p className="text-xs text-muted-foreground">الكوبون المعطل لا يظهر للعملاء</p>
        </div>
        <Switch
          checked={formData.is_active}
          onCheckedChange={v => setFormData({ ...formData, is_active: v })}
        />
      </div>

      <DialogFooter>
        <Button onClick={onSubmit} className="w-full sm:w-auto">{submitLabel}</Button>
      </DialogFooter>
    </div>
  )
}

// ================================================================
// Main Page
// ================================================================
export default function AdminPromoCodesPage() {
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [editingPromo, setEditingPromo] = useState<PromoCode | null>(null)
  const [formData, setFormData] = useState<PromoFormData>(initialForm)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

  // ── جلب الكوبونات ──────────────────────────────────────────────
  const fetchPromoCodes = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('promo_codes')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) { toast.error('فشل تحميل الكوبونات: ' + error.message); setLoading(false); return }
    setPromoCodes(data || [])
    setLoading(false)
  }

  useEffect(() => { fetchPromoCodes() }, [])

  // ── فلترة ──────────────────────────────────────────────────────
  const filtered = promoCodes.filter(p =>
    p.code.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // ── إحصائيات ──────────────────────────────────────────────────
  const stats = {
    total: promoCodes.length,
    active: promoCodes.filter(p => p.is_active).length,
    totalUses: promoCodes.reduce((sum, p) => sum + p.used_count, 0),
    expired: promoCodes.filter(p => p.expires_at && new Date(p.expires_at) < new Date()).length,
  }

  // ── نسخ الكود ─────────────────────────────────────────────────
  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code)
    setCopiedCode(code)
    toast.success(`تم نسخ الكود: ${code}`)
    setTimeout(() => setCopiedCode(null), 2000)
  }

  // ── validation ────────────────────────────────────────────────
  const validateForm = (data: PromoFormData) => {
    if (!data.code.trim()) { toast.error('كود الكوبون مطلوب'); return false }
    if (!/^[A-Z0-9]+$/.test(data.code)) { toast.error('الكود يجب أن يحتوي على أحرف إنجليزية كبيرة وأرقام فقط'); return false }
    if (!data.discount_value || parseFloat(data.discount_value) <= 0) { toast.error('قيمة الخصم مطلوبة وأكبر من صفر'); return false }
    if (data.discount_type === 'percentage' && parseFloat(data.discount_value) > 100) { toast.error('نسبة الخصم لا يمكن أن تتجاوز 100%'); return false }
    return true
  }

  // ── إضافة ─────────────────────────────────────────────────────
  const handleAdd = async () => {
    if (!validateForm(formData)) return

    const payload = {
      code: formData.code.trim(),
      discount_type: formData.discount_type,
      discount_value: parseFloat(formData.discount_value),
      min_order_amount: parseFloat(formData.min_order_amount) || 0,
      max_uses: formData.max_uses ? parseInt(formData.max_uses) : null,
      expires_at: formData.expires_at ? new Date(formData.expires_at).toISOString() : null,
      is_active: formData.is_active,
      used_count: 0,
    }

    const { error } = await supabase.from('promo_codes').insert([payload])
    if (error) {
      if (error.code === '23505') toast.error('هذا الكود موجود بالفعل، اختر كوداً مختلفاً')
      else toast.error('فشل إضافة الكوبون: ' + error.message)
      return
    }

    toast.success('تم إضافة الكوبون بنجاح! 🎉')
    setIsAddOpen(false)
    setFormData(initialForm)
    fetchPromoCodes()
  }

  // ── تعديل ─────────────────────────────────────────────────────
  const openEdit = (promo: PromoCode) => {
    setEditingPromo(promo)
    setFormData({
      code: promo.code,
      discount_type: promo.discount_type,
      discount_value: promo.discount_value.toString(),
      min_order_amount: promo.min_order_amount.toString(),
      max_uses: promo.max_uses?.toString() || '',
      expires_at: promo.expires_at
        ? new Date(promo.expires_at).toISOString().slice(0, 16)
        : '',
      is_active: promo.is_active,
    })
    setIsEditOpen(true)
  }

  const handleEdit = async () => {
    if (!editingPromo || !validateForm(formData)) return

    const payload = {
      code: formData.code.trim(),
      discount_type: formData.discount_type,
      discount_value: parseFloat(formData.discount_value),
      min_order_amount: parseFloat(formData.min_order_amount) || 0,
      max_uses: formData.max_uses ? parseInt(formData.max_uses) : null,
      expires_at: formData.expires_at ? new Date(formData.expires_at).toISOString() : null,
      is_active: formData.is_active,
    }

    const { error } = await supabase.from('promo_codes').update(payload).eq('id', editingPromo.id)
    if (error) { toast.error('فشل تعديل الكوبون: ' + error.message); return }

    toast.success('تم تعديل الكوبون بنجاح!')
    setIsEditOpen(false)
    setEditingPromo(null)
    setFormData(initialForm)
    fetchPromoCodes()
  }

  // ── حذف ───────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('promo_codes').delete().eq('id', id)
    if (error) { toast.error('فشل حذف الكوبون: ' + error.message); return }
    toast.success('تم حذف الكوبون')
    fetchPromoCodes()
  }

  // ── تفعيل / تعطيل سريع ────────────────────────────────────────
  const toggleActive = async (promo: PromoCode) => {
    const { error } = await supabase
      .from('promo_codes')
      .update({ is_active: !promo.is_active })
      .eq('id', promo.id)
    if (error) { toast.error('فشل تغيير الحالة'); return }
    toast.success(promo.is_active ? 'تم تعطيل الكوبون' : 'تم تفعيل الكوبون')
    fetchPromoCodes()
  }

  // ── Helpers ───────────────────────────────────────────────────
  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(price)

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return '—'
    return new Date(dateStr).toLocaleDateString('ar-EG', {
      year: 'numeric', month: 'short', day: 'numeric',
    })
  }

  const isExpired = (promo: PromoCode) =>
    !!promo.expires_at && new Date(promo.expires_at) < new Date()

  const getStatusBadge = (promo: PromoCode) => {
    if (!promo.is_active) return <Badge variant="secondary">معطّل</Badge>
    if (isExpired(promo)) return <Badge variant="destructive">منتهي</Badge>
    if (promo.max_uses !== null && promo.used_count >= promo.max_uses) return <Badge variant="destructive">استُنفد</Badge>
    return <Badge className="bg-green-600 text-white">نشط</Badge>
  }

  const getUsageProgress = (promo: PromoCode) => {
    if (promo.max_uses === null) return null
    return Math.round((promo.used_count / promo.max_uses) * 100)
  }

  // ================================================================
  // Render
  // ================================================================
  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif">كوبونات الخصم</h1>
          <p className="text-muted-foreground">{promoCodes.length} كوبون في النظام</p>
        </div>

        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setFormData(initialForm)}>
              <Plus className="ml-2 h-4 w-4" /> إضافة كوبون جديد
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Tag className="h-5 w-5 text-primary" /> إضافة كوبون خصم جديد
              </DialogTitle>
              <DialogDescription>أدخل بيانات الكوبون الجديد</DialogDescription>
            </DialogHeader>
            <PromoForm formData={formData} setFormData={setFormData} onSubmit={handleAdd} submitLabel="إضافة الكوبون" />
          </DialogContent>
        </Dialog>
      </div>

      {/* ── إحصائيات سريعة ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="border-primary/10">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-muted-foreground">إجمالي الكوبونات</p>
              </div>
              <Tag className="h-8 w-8 text-primary/30" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-green-200">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-green-600">{stats.active}</p>
                <p className="text-xs text-muted-foreground">كوبونات نشطة</p>
              </div>
              <Check className="h-8 w-8 text-green-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-blue-200">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-blue-600">{stats.totalUses}</p>
                <p className="text-xs text-muted-foreground">إجمالي الاستخدامات</p>
              </div>
              <TrendingUp className="h-8 w-8 text-blue-200" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-red-200">
          <CardContent className="pt-4 pb-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-2xl font-bold text-red-500">{stats.expired}</p>
                <p className="text-xs text-muted-foreground">منتهية الصلاحية</p>
              </div>
              <Users className="h-8 w-8 text-red-200" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── بحث ── */}
      <Card className="border-primary/10">
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="ابحث عن كوبون..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pr-10"
              dir="ltr"
            />
          </div>
        </CardContent>
      </Card>

      {/* ── جدول الكوبونات ── */}
      <Card className="border-primary/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Tag className="h-5 w-5 text-primary" /> قائمة الكوبونات
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center py-8 text-muted-foreground">جاري تحميل الكوبونات...</p>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16">
              <Tag className="h-12 w-12 mx-auto mb-4 text-muted-foreground/20" />
              <p className="text-muted-foreground">لا توجد كوبونات بعد</p>
              <p className="text-sm text-muted-foreground mt-1">اضغط على "إضافة كوبون جديد" للبدء</p>
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>الكود</TableHead>
                    <TableHead>نوع الخصم</TableHead>
                    <TableHead>القيمة</TableHead>
                    <TableHead>الحد الأدنى</TableHead>
                    <TableHead>الاستخدام</TableHead>
                    <TableHead>ينتهي في</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead>تفعيل</TableHead>
                    <TableHead className="w-24">إجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(promo => {
                    const progress = getUsageProgress(promo)
                    const expired = isExpired(promo)
                    return (
                      <TableRow
                        key={promo.id}
                        style={{ opacity: (!promo.is_active || expired) ? 0.6 : 1 }}
                      >
                        {/* الكود */}
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => copyCode(promo.code)}
                              className="text-muted-foreground hover:text-primary transition-colors"
                              title="نسخ الكود"
                            >
                              {copiedCode === promo.code
                                ? <Check className="h-4 w-4 text-green-600" />
                                : <Copy className="h-4 w-4" />
                              }
                            </button>
                            <span
                              className="font-mono font-bold text-sm tracking-widest cursor-pointer hover:text-primary transition-colors"
                              onClick={() => copyCode(promo.code)}
                            >
                              {promo.code}
                            </span>
                          </div>
                        </TableCell>

                        {/* نوع الخصم */}
                        <TableCell>
                          <Badge variant="outline" className="gap-1">
                            {promo.discount_type === 'percentage'
                              ? <><Percent className="h-3 w-3" />نسبة</>
                              : <><Banknote className="h-3 w-3" />ثابت</>
                            }
                          </Badge>
                        </TableCell>

                        {/* القيمة */}
                        <TableCell className="font-bold text-primary">
                          {promo.discount_type === 'percentage'
                            ? `${promo.discount_value}%`
                            : formatPrice(promo.discount_value)
                          }
                        </TableCell>

                        {/* الحد الأدنى */}
                        <TableCell className="text-sm text-muted-foreground">
                          {promo.min_order_amount > 0 ? formatPrice(promo.min_order_amount) : '—'}
                        </TableCell>

                        {/* الاستخدام */}
                        <TableCell>
                          <div className="space-y-1 min-w-[80px]">
                            <p className="text-sm font-medium">
                              {promo.used_count}
                              {promo.max_uses !== null && (
                                <span className="text-muted-foreground font-normal"> / {promo.max_uses}</span>
                              )}
                            </p>
                            {progress !== null && (
                              <div className="w-full bg-muted rounded-full h-1.5">
                                <div
                                  className="h-1.5 rounded-full transition-all"
                                  style={{
                                    width: `${Math.min(progress, 100)}%`,
                                    background: progress >= 100 ? '#dc2626' : progress >= 80 ? '#f97316' : '#22c55e',
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        </TableCell>

                        {/* تاريخ الانتهاء */}
                        <TableCell className="text-sm">
                          <span className={expired ? 'text-destructive font-medium' : 'text-muted-foreground'}>
                            {formatDate(promo.expires_at)}
                          </span>
                        </TableCell>

                        {/* الحالة */}
                        <TableCell>{getStatusBadge(promo)}</TableCell>

                        {/* تفعيل/تعطيل */}
                        <TableCell>
                          <Switch
                            checked={promo.is_active}
                            onCheckedChange={() => toggleActive(promo)}
                          />
                        </TableCell>

                        {/* إجراءات */}
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button variant="ghost" size="icon" onClick={() => openEdit(promo)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>حذف الكوبون؟</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    سيتم حذف كوبون <strong>{promo.code}</strong> نهائياً ولا يمكن التراجع.
                                    العملاء اللي استخدموه قبل كده مش هيتأثروا.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDelete(promo.id)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    حذف
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog تعديل */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="h-5 w-5 text-primary" /> تعديل الكوبون
            </DialogTitle>
            <DialogDescription>
              عدّل بيانات الكوبون — التغييرات تسري فوراً
              {editingPromo && (
                <span className="block mt-1 font-mono font-bold text-primary">
                  {editingPromo.code} · استُخدم {editingPromo.used_count} مرة
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <PromoForm formData={formData} setFormData={setFormData} onSubmit={handleEdit} submitLabel="حفظ التغييرات" />
        </DialogContent>
      </Dialog>

    </div>
  )
}