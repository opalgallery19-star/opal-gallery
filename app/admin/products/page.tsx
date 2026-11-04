'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
import { Checkbox } from '@/components/ui/checkbox'
import { Plus, Pencil, Trash2, Search, Package, Ruler, Frame, Tag, ImageIcon, Settings, AlignRight, AlignCenter, AlignJustify, Bold, Upload, Loader2, ArrowUp, ArrowDown, LayoutList, Timer } from 'lucide-react'
import { toast } from 'sonner'
import { DEFAULT_FRAMING, type FramingOption } from '@/lib/types'
import { PAINTING_COLORS } from '@/lib/colors'
import { StyledTextField } from '@/components/admin/styled-text-field'
import type { SpanMap } from '@/lib/styled-text'

// تاب في قسم "قصة اللوحة" — الاسم والمحتوى بيتحكم فيهم الأدمن
type StoryTab = {
  id: string; title: string; content: string
  // نوع التاب: نص حر أو جدول مواصفات (صفوف: الاسم / القيمة)
  type?: 'text' | 'specs'; rows?: { label: string; value: string }[]
  // تنسيق اسم التاب
  titleSize?: number; titleFont?: string; titleColor?: string; titleBold?: boolean
  // تنسيق محتوى التاب (لو فاضي بياخد تنسيق الوصف الأساسي)
  size?: number; font?: string; color?: string; align?: 'right' | 'center' | 'justify'
  bold?: boolean; italic?: boolean; lineHeight?: number
  // تنسيق كل كلمة لوحدها: النص فيه [[id|كلمة]] والتنسيق هنا بالـ id
  spans?: SpanMap
}
const STORY_FONTS = [
  { id: '', label: 'الخط الافتراضي' },
  { id: 'var(--font-tajawal)', label: 'تجوال' },
  { id: 'var(--font-cairo)', label: 'القاهرة' },
  { id: 'var(--font-almarai)', label: 'المراعي' },
  { id: 'var(--font-amiri)', label: 'أميري (نسخ)' },
  { id: 'var(--font-elmessiri)', label: 'المسيري' },
  { id: 'var(--font-reemkufi)', label: 'ريم كوفي' },
  { id: 'var(--font-lalezar)', label: 'لالزار (عناوين)' },
  { id: 'var(--font-arefruqaa)', label: 'عارف رقعة' },
]
const STORY_SIZES = [12, 13, 14, 15, 16, 18, 20, 22, 24, 28, 32]
// ISO من الداتابيز -> قيمة تقبلها input[type=datetime-local]
const toLocalInput = (iso?: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p2 = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`
}
const newStoryTabId = () => `tab-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

// ================================================================
// ألوان البرواز
// ================================================================
const FRAME_COLORS = [
  { id: 'none',   label: 'بدون برواز', color: 'transparent', border: '2px dashed #ccc' },
  { id: 'gold',   label: 'ذهبي',        color: '#C9A84C',     border: '2px solid #C9A84C' },
  { id: 'black',  label: 'أسود',         color: '#1a1a1a',     border: '2px solid #1a1a1a' },
  { id: 'white',  label: 'أبيض',         color: '#f0ece0',     border: '2px solid #ccc' },
  { id: 'silver', label: 'فضي',          color: '#b0b8c1',     border: '2px solid #b0b8c1' },
  { id: 'brown',  label: 'بني خشبي',    color: '#6b3f1f',     border: '2px solid #6b3f1f' },
  { id: 'navy',   label: 'كحلي',         color: '#0A1729',     border: '2px solid #0A1729' },
]

// ✅ خيارات تنسيق الوصف
const DESCRIPTION_FONT_SIZES = [
  { id: '13', label: 'صغير' },
  { id: '15', label: 'عادي' },
  { id: '17', label: 'متوسط' },
  { id: '19', label: 'كبير' },
  { id: '22', label: 'كبير جداً' },
]

const DESCRIPTION_COLORS = [
  { id: '#4b5563', label: 'رمادي (افتراضي)' },
  { id: '#0A1729', label: 'كحلي غامق' },
  { id: '#1a1a1a', label: 'أسود' },
  { id: '#C9A84C', label: 'ذهبي' },
  { id: '#6b3f1f', label: 'بني' },
  { id: '#7c2d12', label: 'بني محمر' },
]

// ✅ إعدادات رفع الصور
const IMAGES_BUCKET = 'products' // اسم الـ Bucket في Supabase Storage
const MAX_IMAGE_SIZE_MB = 25
const COMPRESS_MAX_DIMENSION = 2000 // أقصى عرض/ارتفاع للصورة بعد الضغط (بكسل)
const COMPRESS_QUALITY = 0.82 // جودة ضغط JPEG (من 0 إلى 1)

type ImageEntry = {
  url: string
  frameId: string
}

type SupabaseProduct = {
  id: string
  title: string
  title_ar: string
  subtitle: string | null
  price: number
  old_price: number | null
  discount_percentage: number | null
  description: string
  description_ar: string
  description_font_size: number | null
  description_color: string | null
  description_align: string | null
  description_bold: boolean | null
  image: string
  stock: number
  category: string
  category_ar: string
  artist: string
  artist_ar: string
  artist_bio: string
  artist_bio_ar: string
  artist_inspiration_ar: string
  painting_story: string
  painting_story_ar: string
  story_tabs?: StoryTab[] | null
  size: string
  size_ar: string
  medium: string
  medium_ar: string
  year: number
  featured: boolean
  is_new: boolean
  is_offer: boolean // ✅ جديد — هل المنتج ده جزء من عرض؟
  offer_ends_at?: string | null
  seo_title?: string | null
  seo_description?: string | null
  seo_keywords?: string | null
  created_at: string
  dominant_colors: string[]
  frame_color: string
  available_size_ids: string[] | null // ✅ جديد
}

type ProductFormData = {
  title: string
  titleAr: string
  subtitle: string
  price: string
  oldPrice: string
  discountPercentage: string
  description: string
  descriptionAr: string
  descriptionFontSize: string
  descriptionColor: string
  descriptionAlign: 'right' | 'center' | 'justify'
  descriptionBold: boolean
  image: string
  images: ImageEntry[]
  newImageUrl: string
  newImageFrameId: string
  stock: string
  category: string
  artist: string
  artistAr: string
  artistBio: string
  artistBioAr: string
  size: string
  sizeAr: string
  medium: string
  mediumAr: string
  year: string
  featured: boolean
  isNew: boolean
  isOffer: boolean // ✅ جديد — هل المنتج ده جزء من عرض؟
  offerEndsAt: string // وقت انتهاء العرض (datetime-local) — فاضي = من غير عداد
  seoTitle: string; seoDescription: string; seoKeywords: string // SEO
  frameColor: string
  selectedSizeIds: string[]
  selectedColorIds: string[]
  artistInspirationAr: string
  paintingStory: string
  paintingStoryAr: string
  storyTabs: StoryTab[]
}

type SupabaseFrame = {
  id: string
  name_ar: string
  name_en: string
  price_modifier: number
  sort_order: number
  is_active: boolean
}

// ✅ جديد — نوع الحجم من Supabase
type SupabaseSize = {
  id: string
  dimensions_ar: string
  dimensions_en: string | null
  price_modifier: number
  sort_order: number
  is_active: boolean
}

type AutocompleteSuggestions = {
  artists: string[]
  artistsAr: string[]
  categories: string[]
  mediums: string[]
  sizes: string[]
  prices: string[]
  bios: string[]
}

// ================================================================
// مكون إدارة الإطارات
// ================================================================
const FramingManager = ({
  frames,
  onFramesChange,
}: {
  frames: SupabaseFrame[]
  onFramesChange: () => void
}) => {
  const [newNameAr, setNewNameAr] = useState('')
  const [newNameEn, setNewNameEn] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [editingFrame, setEditingFrame] = useState<SupabaseFrame | null>(null)
  const [editNameAr, setEditNameAr] = useState('')
  const [editNameEn, setEditNameEn] = useState('')
  const [editPrice, setEditPrice] = useState('')

  const handleAdd = async () => {
    if (!newNameAr.trim()) { toast.error('اسم الإطار بالعربي مطلوب'); return }
    const price = parseFloat(newPrice) || 0
    const generatedId = (newNameEn || newNameAr)
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_\u0600-\u06FF]/g, '')

    const { error } = await supabase.from('framing_options').insert([{
      id: generatedId,
      name_ar: newNameAr.trim(),
      name_en: newNameEn.trim() || newNameAr.trim(),
      price_modifier: price,
      sort_order: frames.length,
      is_active: true,
    }])

    if (error) { toast.error('فشل إضافة الإطار: ' + error.message); return }
    toast.success('تم إضافة الإطار بنجاح!')
    setNewNameAr(''); setNewNameEn(''); setNewPrice('')
    onFramesChange()
  }

  const handleDelete = async (id: string) => {
    const isDefault = DEFAULT_FRAMING.some(f => f.id === id)
    if (isDefault) { toast.error('لا يمكن حذف الإطارات الأساسية'); return }
    const { error } = await supabase.from('framing_options').delete().eq('id', id)
    if (error) { toast.error('فشل حذف الإطار: ' + error.message); return }
    toast.success('تم حذف الإطار')
    onFramesChange()
  }

  const openEdit = (frame: SupabaseFrame) => {
    setEditingFrame(frame)
    setEditNameAr(frame.name_ar)
    setEditNameEn(frame.name_en)
    setEditPrice(frame.price_modifier.toString())
  }

  const handleEdit = async () => {
    if (!editingFrame || !editNameAr.trim()) { toast.error('اسم الإطار بالعربي مطلوب'); return }
    const { error } = await supabase
      .from('framing_options')
      .update({
        name_ar: editNameAr.trim(),
        name_en: editNameEn.trim() || editNameAr.trim(),
        price_modifier: parseFloat(editPrice) || 0,
      })
      .eq('id', editingFrame.id)

    if (error) { toast.error('فشل تعديل الإطار: ' + error.message); return }
    toast.success('تم تعديل الإطار بنجاح!')
    setEditingFrame(null)
    onFramesChange()
  }

  const toggleActive = async (frame: SupabaseFrame) => {
    const { error } = await supabase
      .from('framing_options')
      .update({ is_active: !frame.is_active })
      .eq('id', frame.id)
    if (error) { toast.error('فشل تغيير الحالة'); return }
    onFramesChange()
  }

  return (
    <div className="space-y-4">
      <div className="border rounded-lg overflow-x-auto">
        <table style={{ width: '100%', minWidth: 420, borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
              <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12, color: '#6b7280', fontWeight: 600 }}>الاسم</th>
              <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12, color: '#6b7280', fontWeight: 600 }}>السعر الإضافي</th>
              <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12, color: '#6b7280', fontWeight: 600 }}>مُفعّل</th>
              <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12, color: '#6b7280', fontWeight: 600 }}>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {frames.map((frame, idx) => {
              const isDefault = DEFAULT_FRAMING.some(f => f.id === frame.id)
              return (
                <tr key={frame.id} style={{ borderBottom: '1px solid #f3f4f6', background: idx % 2 === 0 ? '#fff' : '#fafafa' }}>
                  <td style={{ padding: '8px 12px' }}>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 600 }}>{frame.name_ar}</p>
                      <p style={{ fontSize: 11, color: '#9ca3af' }}>{frame.name_en}</p>
                    </div>
                  </td>
                  <td style={{ padding: '8px 12px', fontSize: 13 }}>
                    {frame.price_modifier === 0
                      ? <span style={{ color: '#6b7280' }}>مجاناً</span>
                      : <span style={{ color: '#C9A84C', fontWeight: 700 }}>+ {frame.price_modifier.toLocaleString('ar-EG')} ج.م</span>
                    }
                  </td>
                  <td style={{ padding: '8px 12px' }}>
                    <Switch checked={frame.is_active} onCheckedChange={() => toggleActive(frame)} />
                  </td>
                  <td style={{ padding: '8px 12px' }}>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <Button variant="ghost" size="icon" onClick={() => openEdit(frame)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {!isDefault && (
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>حذف الإطار؟</AlertDialogTitle>
                              <AlertDialogDescription>
                                سيتم حذف إطار &quot;{frame.name_ar}&quot; نهائياً.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>إلغاء</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(frame.id)} className="bg-destructive text-destructive-foreground">حذف</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      )}
                      {isDefault && (
                        <span style={{ fontSize: 10, color: '#9ca3af', padding: '4px 6px' }}>أساسي</span>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div style={{ background: '#f0f9ff', border: '1.5px dashed #93c5fd', borderRadius: 8, padding: 14 }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: '#0A1729', marginBottom: 10 }}>➕ إضافة إطار جديد</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
          <div>
            <Label style={{ fontSize: 11 }}>الاسم بالعربي *</Label>
            <Input value={newNameAr} onChange={(e) => setNewNameAr(e.target.value)} placeholder="مثال: خشب بني" className="mt-1" />
          </div>
          <div>
            <Label style={{ fontSize: 11 }}>الاسم بالإنجليزي</Label>
            <Input value={newNameEn} onChange={(e) => setNewNameEn(e.target.value)} placeholder="Brown Wood" dir="ltr" className="mt-1 text-left" />
          </div>
          <div>
            <Label style={{ fontSize: 11 }}>السعر الإضافي (ج.م)</Label>
            <Input type="number" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="0" dir="ltr" className="mt-1 text-left" />
          </div>
        </div>
        <Button onClick={handleAdd} disabled={!newNameAr.trim()} size="sm">
          <Plus className="h-4 w-4 ml-1" /> إضافة الإطار
        </Button>
      </div>

      <Dialog open={!!editingFrame} onOpenChange={(open) => { if (!open) setEditingFrame(null) }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>تعديل الإطار</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>الاسم بالعربي *</Label>
              <Input value={editNameAr} onChange={(e) => setEditNameAr(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label>الاسم بالإنجليزي</Label>
              <Input value={editNameEn} onChange={(e) => setEditNameEn(e.target.value)} dir="ltr" className="mt-1 text-left" />
            </div>
            <div>
              <Label>السعر الإضافي (ج.م)</Label>
              <Input type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} dir="ltr" className="mt-1 text-left" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingFrame(null)}>إلغاء</Button>
            <Button onClick={handleEdit}>حفظ التغييرات</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ================================================================
// ✅ مكون إدارة الأحجام (جديد — نفس نمط FramingManager)
// ================================================================
const SizesManager = ({
  sizes,
  onSizesChange,
}: {
  sizes: SupabaseSize[]
  onSizesChange: () => void
}) => {
  const [newDimAr, setNewDimAr] = useState('')
  const [newDimEn, setNewDimEn] = useState('')
  const [newPrice, setNewPrice] = useState('')
  const [editingSize, setEditingSize] = useState<SupabaseSize | null>(null)
  const [editDimAr, setEditDimAr] = useState('')
  const [editDimEn, setEditDimEn] = useState('')
  const [editPrice, setEditPrice] = useState('')

  const handleAdd = async () => {
    if (!newDimAr.trim()) { toast.error('حجم اللوحة بالعربي مطلوب'); return }
    const price = parseFloat(newPrice) || 0
    const generatedId = (newDimEn || newDimAr)
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_\u0600-\u06FF]/g, '')

    const { error } = await supabase.from('size_options').insert([{
      id: generatedId,
      dimensions_ar: newDimAr.trim(),
      dimensions_en: newDimEn.trim() || newDimAr.trim(),
      price_modifier: price,
      sort_order: sizes.length,
      is_active: true,
    }])

    if (error) { toast.error('فشل إضافة الحجم: ' + error.message); return }
    toast.success('تم إضافة الحجم بنجاح!')
    setNewDimAr(''); setNewDimEn(''); setNewPrice('')
    onSizesChange()
  }

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('size_options').delete().eq('id', id)
    if (error) { toast.error('فشل حذف الحجم: ' + error.message); return }
    toast.success('تم حذف الحجم')
    onSizesChange()
  }

  const openEdit = (size: SupabaseSize) => {
    setEditingSize(size)
    setEditDimAr(size.dimensions_ar)
    setEditDimEn(size.dimensions_en || '')
    setEditPrice(size.price_modifier.toString())
  }

  const handleEdit = async () => {
    if (!editingSize || !editDimAr.trim()) { toast.error('حجم اللوحة بالعربي مطلوب'); return }
    const { error } = await supabase
      .from('size_options')
      .update({
        dimensions_ar: editDimAr.trim(),
        dimensions_en: editDimEn.trim() || editDimAr.trim(),
        price_modifier: parseFloat(editPrice) || 0,
      })
      .eq('id', editingSize.id)

    if (error) { toast.error('فشل تعديل الحجم: ' + error.message); return }
    toast.success('تم تعديل الحجم بنجاح!')
    setEditingSize(null)
    onSizesChange()
  }

  const toggleActive = async (size: SupabaseSize) => {
    const { error } = await supabase
      .from('size_options')
      .update({ is_active: !size.is_active })
      .eq('id', size.id)
    if (error) { toast.error('فشل تغيير الحالة'); return }
    onSizesChange()
  }

  return (
    <div className="space-y-4">
      <div className="border rounded-lg overflow-x-auto">
        <table style={{ width: '100%', minWidth: 420, borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
              <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12, color: '#6b7280', fontWeight: 600 }}>الحجم</th>
              <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12, color: '#6b7280', fontWeight: 600 }}>السعر الإضافي</th>
              <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12, color: '#6b7280', fontWeight: 600 }}>مُفعّل</th>
              <th style={{ padding: '8px 12px', textAlign: 'right', fontSize: 12, color: '#6b7280', fontWeight: 600 }}>إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {sizes.map((size, idx) => (
              <tr key={size.id} style={{ borderBottom: '1px solid #f3f4f6', background: idx % 2 === 0 ? '#fff' : '#fafafa' }}>
                <td style={{ padding: '8px 12px' }}>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600 }}>{size.dimensions_ar}</p>
                    <p style={{ fontSize: 11, color: '#9ca3af' }}>{size.dimensions_en}</p>
                  </div>
                </td>
                <td style={{ padding: '8px 12px', fontSize: 13 }}>
                  {size.price_modifier === 0
                    ? <span style={{ color: '#6b7280' }}>مجاناً</span>
                    : <span style={{ color: '#C9A84C', fontWeight: 700 }}>+ {size.price_modifier.toLocaleString('ar-EG')} ج.م</span>
                  }
                </td>
                <td style={{ padding: '8px 12px' }}>
                  <Switch checked={size.is_active} onCheckedChange={() => toggleActive(size)} />
                </td>
                <td style={{ padding: '8px 12px' }}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <Button variant="ghost" size="icon" onClick={() => openEdit(size)}>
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
                          <AlertDialogTitle>حذف الحجم؟</AlertDialogTitle>
                          <AlertDialogDescription>
                            سيتم حذف حجم &quot;{size.dimensions_ar}&quot; نهائياً.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>إلغاء</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(size.id)} className="bg-destructive text-destructive-foreground">حذف</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ background: '#f0f9ff', border: '1.5px dashed #93c5fd', borderRadius: 8, padding: 14 }}>
        <p style={{ fontSize: 13, fontWeight: 700, color: '#0A1729', marginBottom: 10 }}>➕ إضافة حجم جديد</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
          <div>
            <Label style={{ fontSize: 11 }}>الحجم بالعربي *</Label>
            <Input value={newDimAr} onChange={(e) => setNewDimAr(e.target.value)} placeholder="مثال: ٨٠×١٢٠ سم" className="mt-1" />
          </div>
          <div>
            <Label style={{ fontSize: 11 }}>الحجم بالإنجليزي</Label>
            <Input value={newDimEn} onChange={(e) => setNewDimEn(e.target.value)} placeholder="80x120cm" dir="ltr" className="mt-1 text-left" />
          </div>
          <div>
            <Label style={{ fontSize: 11 }}>السعر الإضافي (ج.م)</Label>
            <Input type="number" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="0" dir="ltr" className="mt-1 text-left" />
          </div>
        </div>
        <Button onClick={handleAdd} disabled={!newDimAr.trim()} size="sm">
          <Plus className="h-4 w-4 ml-1" /> إضافة الحجم
        </Button>
      </div>

      <Dialog open={!!editingSize} onOpenChange={(open) => { if (!open) setEditingSize(null) }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>تعديل الحجم</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div>
              <Label>الحجم بالعربي *</Label>
              <Input value={editDimAr} onChange={(e) => setEditDimAr(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label>الحجم بالإنجليزي</Label>
              <Input value={editDimEn} onChange={(e) => setEditDimEn(e.target.value)} dir="ltr" className="mt-1 text-left" />
            </div>
            <div>
              <Label>السعر الإضافي (ج.م)</Label>
              <Input type="number" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} dir="ltr" className="mt-1 text-left" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingSize(null)}>إلغاء</Button>
            <Button onClick={handleEdit}>حفظ التغييرات</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ================================================================
// ProductForm
// ================================================================
const ProductForm = ({
  formData, setFormData, onSubmit, submitLabel, availableFrames, availableSizes, suggestions, otherProducts,
}: {
  formData: ProductFormData
  setFormData: (data: ProductFormData) => void
  onSubmit: () => void
  submitLabel: string
  availableFrames: FramingOption[]
  availableSizes: SupabaseSize[] // ✅ جديد
  suggestions: AutocompleteSuggestions
  otherProducts: { id: string; title_ar: string; story_tabs?: StoryTab[] | null }[]
}) => {
  const [copyFromId, setCopyFromId] = useState('')
  // ✅ جديد — حالة رفع الصورة
  const [uploading, setUploading] = useState(false)
  const [mainImageUrl, setMainImageUrl] = useState('') // ✅ جديد — رابط الصورة الرئيسية

  const toggleSize = (id: string) => {
    setFormData({
      ...formData,
      selectedSizeIds: formData.selectedSizeIds.includes(id)
        ? formData.selectedSizeIds.filter(s => s !== id)
        : [...formData.selectedSizeIds, id],
    })
  }

  const toggleColor = (id: string) => {
    setFormData({
      ...formData,
      selectedColorIds: formData.selectedColorIds.includes(id)
        ? formData.selectedColorIds.filter(c => c !== id)
        : [...formData.selectedColorIds, id],
    })
  }

  const addImage = () => {
    const url = formData.newImageUrl.trim()
    if (!url) return
    const newEntry: ImageEntry = { url, frameId: formData.newImageFrameId || 'none' }
    const newImages = [...formData.images, newEntry]
    setFormData({ ...formData, images: newImages, image: newImages[0].url, newImageUrl: '', newImageFrameId: 'none' })
  }

  // ✅ جديد — ضغط الصورة قبل الرفع (بيقلل الحجم بشكل كبير من غير ما الجودة تتأثر بشكل ملحوظ)
  const compressImage = (file: File): Promise<Blob> => {
    return new Promise((resolve, reject) => {
      const img = document.createElement('img')
      const objectUrl = URL.createObjectURL(file)

      img.onload = () => {
        URL.revokeObjectURL(objectUrl)

        let { width, height } = img
        if (width > COMPRESS_MAX_DIMENSION || height > COMPRESS_MAX_DIMENSION) {
          if (width > height) {
            height = Math.round((height * COMPRESS_MAX_DIMENSION) / width)
            width = COMPRESS_MAX_DIMENSION
          } else {
            width = Math.round((width * COMPRESS_MAX_DIMENSION) / height)
            height = COMPRESS_MAX_DIMENSION
          }
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) { reject(new Error('تعذر إنشاء Canvas للضغط')); return }
        ctx.drawImage(img, 0, 0, width, height)

        canvas.toBlob(
          (blob) => {
            if (!blob) { reject(new Error('فشل ضغط الصورة')); return }
            resolve(blob)
          },
          'image/jpeg',
          COMPRESS_QUALITY
        )
      }

      img.onerror = () => {
        URL.revokeObjectURL(objectUrl)
        reject(new Error('تعذر قراءة الصورة'))
      }

      img.src = objectUrl
    })
  }

  // ✅ جديد — رفع ملف واحد (ضغط + رفع لـ Supabase) وبيرجّع الرابط أو null لو فشل
  const uploadOne = async (file: File): Promise<string | null> => {
    let uploadBlob: Blob = file
    try {
      uploadBlob = await compressImage(file)
    } catch {
      uploadBlob = file
    }
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`
    const { error: uploadError } = await supabase.storage
      .from(IMAGES_BUCKET)
      .upload(fileName, uploadBlob, { cacheControl: '3600', upsert: false, contentType: 'image/jpeg' })
    if (uploadError) return null
    const { data: urlData } = supabase.storage.from(IMAGES_BUCKET).getPublicUrl(fileName)
    return urlData.publicUrl
  }

  // ✅ جديد — فلترة الملفات (نوع صورة + حجم مقبول)
  const filterValidFiles = (files: File[]): File[] => {
    const valid: File[] = []
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        toast.error(`"${file.name}" مش ملف صورة — تم تجاهله`)
        continue
      }
      if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
        toast.error(`"${file.name}" حجمه أكبر من ${MAX_IMAGE_SIZE_MB} ميجا — تم تجاهله`)
        continue
      }
      valid.push(file)
    }
    return valid
  }

  // ✅ جديد — تعيين/استبدال الصورة الرئيسية (دايماً أول عنصر في images)
  const setMainImage = (url: string) => {
    const existingFrame = formData.images[0]?.frameId || 'none'
    const rest = formData.images.slice(1)
    const newImages: ImageEntry[] = [{ url, frameId: existingFrame }, ...rest]
    setFormData({ ...formData, images: newImages, image: url })
  }

  const handleMainFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const [valid] = filterValidFiles([file])
    if (!valid) { e.target.value = ''; return }
    setUploading(true)
    try {
      const url = await uploadOne(valid)
      if (!url) { toast.error('فشل رفع الصورة الرئيسية'); return }
      setMainImage(url)
      toast.success('تم رفع الصورة الرئيسية بنجاح!')
    } catch {
      toast.error('فشل رفع الصورة الرئيسية')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const addMainImageByUrl = () => {
    const url = mainImageUrl.trim()
    if (!url) return
    setMainImage(url)
    setMainImageUrl('')
  }

  // ✅ معدّل — رفع أكتر من صورة (الصور الإضافية) من الجهاز مرة واحدة
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files
    if (!fileList || fileList.length === 0) return

    const validFiles = filterValidFiles(Array.from(fileList))
    if (validFiles.length === 0) {
      e.target.value = ''
      return
    }

    setUploading(true)
    const newEntries: ImageEntry[] = []
    let successCount = 0
    let failCount = 0

    try {
      for (const file of validFiles) {
        try {
          const url = await uploadOne(file)
          if (!url) { failCount++; continue }
          newEntries.push({ url, frameId: formData.newImageFrameId || 'none' })
          successCount++
        } catch {
          failCount++
        }
      }

      if (newEntries.length > 0) {
        const newImages = [...formData.images, ...newEntries]
        setFormData({ ...formData, images: newImages, image: newImages[0].url })
      }

      if (successCount > 0) {
        toast.success(
          successCount === 1
            ? 'تم رفع الصورة بنجاح!'
            : `تم رفع ${successCount} صور بنجاح!`
        )
      }
      if (failCount > 0) {
        toast.error(`فشل رفع ${failCount} من الصور`)
      }
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const removeImage = (index: number) => {
    const newImages = formData.images.filter((_, i) => i !== index)
    setFormData({ ...formData, images: newImages, image: newImages[0]?.url || '' })
  }

  const makePrimary = (index: number) => {
    if (index === 0) return
    const newImages = [...formData.images]
    const [moved] = newImages.splice(index, 1)
    newImages.unshift(moved)
    setFormData({ ...formData, images: newImages, image: newImages[0].url })
  }

  const updateImageFrame = (index: number, frameId: string) => {
    const newImages = formData.images.map((img, i) => i === index ? { ...img, frameId } : img)
    setFormData({ ...formData, images: newImages })
  }

  useEffect(() => {
    const oldPrice = parseFloat(formData.oldPrice)
    const discount = parseFloat(formData.discountPercentage)
    if (oldPrice > 0 && discount > 0 && discount < 100) {
      const calculated = Math.round(oldPrice * (1 - discount / 100))
      setFormData({ ...formData, price: calculated.toString() })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.oldPrice, formData.discountPercentage])

  const framesFromImages = [...new Set(formData.images.map(img => img.frameId))]
    .map(frameId => availableFrames.find(f => f.id === frameId))
    .filter(Boolean) as FramingOption[]

  return (
    <div className="grid gap-4 py-4 max-h-[65vh] overflow-y-auto pr-1">

      <datalist id="dl-artist-ar">{suggestions.artistsAr.map(v => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-artist-en">{suggestions.artists.map(v => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-category">{suggestions.categories.map(v => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-medium">{suggestions.mediums.map(v => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-size">{suggestions.sizes.map(v => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-price">{suggestions.prices.map(v => <option key={v} value={v} />)}</datalist>
      <datalist id="dl-bio">{suggestions.bios.map(v => <option key={v} value={v} />)}</datalist>

      {/* الاسم */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>اسم المنتج (عربي) *</Label>
          <Input value={formData.titleAr} onChange={(e) => setFormData({ ...formData, titleAr: e.target.value })} placeholder="غروب الصحراء" />
        </div>
        <div className="space-y-2">
          <Label>اسم المنتج (إنجليزي)</Label>
          <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} placeholder="Desert Sunset" dir="ltr" className="text-left" />
        </div>
      </div>

      {/* العنوان التعريفي / Subtitle */}
      <div className="space-y-2">
        <Label htmlFor="subtitle">العنوان التعريفي / Subtitle</Label>
        <Input
          id="subtitle"
          value={formData.subtitle}
          onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
          placeholder="مثال: لوحة من مجموعة الواحات المحدودة"
        />
        <p className="text-xs text-muted-foreground">
          سطر صغير يظهر تحت اسم اللوحة في الكارت وصفحة المنتج — اختياري.
        </p>
      </div>

      {/* الكمية */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>المخزون (داخلي — مش بيظهر للعملاء) *</Label>
          <Input type="number" value={formData.stock} onChange={(e) => setFormData({ ...formData, stock: e.target.value })} placeholder="5" dir="ltr" className="text-left" />
        </div>
      </div>

      {/* السعر والخصم */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          <Tag className="h-4 w-4 text-primary" /> السعر والخصم
        </Label>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>السعر الأصلي (قبل الخصم) *</Label>
            <Input
              type="number"
              value={formData.oldPrice}
              onChange={(e) => setFormData({ ...formData, oldPrice: e.target.value })}
              placeholder="6000"
              dir="ltr"
              className="text-left"
              list="dl-price"
            />
          </div>
          <div className="space-y-2">
            <Label>نسبة الخصم %</Label>
            <Input type="number" value={formData.discountPercentage} onChange={(e) => setFormData({ ...formData, discountPercentage: e.target.value })} placeholder="10" min="0" max="99" dir="ltr" className="text-left" />
          </div>
        </div>

        <div className="space-y-2">
          <Label>السعر بعد الخصم (محسوب تلقائياً)</Label>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            background: formData.price ? 'rgba(201,168,76,0.08)' : '#f9fafb',
            border: formData.price ? '1.5px solid #C9A84C' : '1.5px solid #e5e7eb',
            borderRadius: 8, padding: '10px 14px',
          }}>
            {formData.price ? (
              <>
                <span style={{ fontSize: 22, fontWeight: 800, color: '#0A1729' }}>
                  {Number(formData.price).toLocaleString('ar-EG')}
                </span>
                <span style={{ fontSize: 14, color: '#6b7280' }}>ج.م</span>
                {formData.oldPrice && (
                  <span style={{ fontSize: 13, color: '#9ca3af', textDecoration: 'line-through', marginRight: 'auto' }}>
                    {Number(formData.oldPrice).toLocaleString('ar-EG')} ج.م
                  </span>
                )}
                {formData.discountPercentage && (
                  <Badge style={{ background: '#dc2626', color: '#fff' }}>خصم {formData.discountPercentage}%</Badge>
                )}
              </>
            ) : (
              <span style={{ fontSize: 13, color: '#9ca3af' }}>
                أدخل السعر الأصلي ونسبة الخصم لتظهر النتيجة هنا
              </span>
            )}
          </div>
          {!formData.discountPercentage && (
            <div className="mt-2">
              <Label style={{ fontSize: 11, color: '#6b7280' }}>أو أدخل السعر مباشرة (بدون خصم)</Label>
              <Input
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="4500"
                dir="ltr"
                className="text-left mt-1"
                list="dl-price"
              />
            </div>
          )}
        </div>
      </div>

      {/* التصنيف والسنة */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>التصنيف *</Label>
          <Input
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            placeholder="مثال: خط عربي، تجريدي..."
            list="dl-category"
          />
        </div>
        <div className="space-y-2">
          <Label>السنة</Label>
          <Input type="number" value={formData.year} onChange={(e) => setFormData({ ...formData, year: e.target.value })} placeholder="2024" dir="ltr" className="text-left" />
        </div>
      </div>

      {/* ✅ جديد — الصورة الرئيسية (للأدمن بس — هي أول صورة بتظهر في المتجر) */}
      <div className="space-y-3 border rounded-lg p-4" style={{ borderColor: '#C9A84C', background: 'rgba(201,168,76,0.05)' }}>
        <Label className="flex items-center gap-2 text-base font-semibold">
          <ImageIcon className="h-4 w-4 text-primary" /> الصورة الرئيسية
        </Label>
        <p className="text-xs text-muted-foreground">
          ارفع هنا الصورة اللي عايزها تظهر في المتجر الأول (في الكارت وأول صورة في صفحة المنتج). بعد الرفع اختار لها بدون برواز أو ببرواز، وبعدها ضيف باقي الصور تحت.
        </p>

        {formData.images.length === 0 ? (
          <div style={{ background: '#fff', borderRadius: 8, padding: 10, border: '1.5px dashed #C9A84C' }}>
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <input
                type="file"
                id="product-main-image-upload"
                accept="image/*"
                onChange={handleMainFileUpload}
                disabled={uploading}
                style={{ display: 'none' }}
              />
              <label
                htmlFor="product-main-image-upload"
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '8px 16px', borderRadius: 6,
                  cursor: uploading ? 'not-allowed' : 'pointer',
                  background: uploading ? '#e5e7eb' : '#0A1729',
                  color: uploading ? '#9ca3af' : '#C9A84C',
                  fontSize: 13, fontWeight: 600,
                }}
              >
                {uploading ? (<><Loader2 size={14} className="animate-spin" /> جاري الرفع...</>) : (<><Upload size={14} /> رفع الصورة الرئيسية</>)}
              </label>
              <span style={{ fontSize: 11, color: '#9ca3af' }}>أو الصق رابط جاهز تحت</span>
            </div>
            <div className="flex gap-2">
              <Input
                value={mainImageUrl}
                onChange={(e) => setMainImageUrl(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addMainImageByUrl() } }}
                placeholder="https://... (رابط الصورة الرئيسية)"
                dir="ltr"
                className="text-left flex-1"
              />
              <Button type="button" variant="outline" onClick={addMainImageByUrl} disabled={!mainImageUrl.trim()}>
                <Plus className="h-4 w-4 ml-1" /> إضافة
              </Button>
            </div>
            <p className="text-xs text-destructive mt-2">لازم ترفع الصورة الرئيسية الأول *</p>
          </div>
        ) : (
          (() => {
            const entry = formData.images[0]
            return (
              <div style={{
                display: 'flex', alignItems: 'center', gap: 12,
                background: 'rgba(201,168,76,0.07)', border: '1.5px solid #C9A84C',
                borderRadius: 8, padding: '8px 10px',
              }}>
                <div style={{ position: 'relative', flexShrink: 0 }}>
                  <img
                    src={entry.url}
                    alt="الصورة الرئيسية"
                    style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 5, border: '2px solid #ddd' }}
                    onError={(e) => { (e.target as HTMLImageElement).style.background = '#f0f0f0' }}
                  />
                  <span style={{ position: 'absolute', bottom: 3, right: 3, background: '#C9A84C', color: '#0A1729', fontSize: 8, fontWeight: 700, padding: '1px 4px', borderRadius: 3 }}>رئيسية</span>
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Frame size={13} style={{ color: '#C9A84C', flexShrink: 0 }} />
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#555' }}>الصورة دي: بدون برواز ولا ببرواز؟</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {availableFrames.map(frame => (
                      <button
                        key={frame.id}
                        type="button"
                        onClick={() => updateImageFrame(0, frame.id)}
                        style={{
                          padding: '3px 10px', borderRadius: 5, fontSize: 11, cursor: 'pointer',
                          border: entry.frameId === frame.id ? '2px solid #C9A84C' : '1.5px solid #ddd',
                          background: entry.frameId === frame.id ? 'rgba(201,168,76,0.13)' : '#fff',
                          fontWeight: entry.frameId === frame.id ? 700 : 400,
                          color: entry.frameId === frame.id ? '#0A1729' : '#555',
                          transition: 'all 0.15s',
                        }}
                      >
                        {frame.nameAr}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flexShrink: 0 }}>
                  <input
                    type="file"
                    id="product-main-image-replace"
                    accept="image/*"
                    onChange={handleMainFileUpload}
                    disabled={uploading}
                    style={{ display: 'none' }}
                  />
                  <label
                    htmlFor="product-main-image-replace"
                    style={{ background: '#0A1729', color: '#C9A84C', borderRadius: 5, fontSize: 10, fontWeight: 700, padding: '3px 8px', cursor: uploading ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap', textAlign: 'center' }}
                  >
                    {uploading ? 'جاري الرفع...' : 'تغيير الصورة'}
                  </label>
                  <button type="button" onClick={() => removeImage(0)} style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 5, fontSize: 10, fontWeight: 700, padding: '3px 8px', cursor: 'pointer' }}>حذف</button>
                </div>
              </div>
            )
          })()
        )}
      </div>

      {/* معرض الصور — باقي الصور (بتظهر بعد رفع الصورة الرئيسية) */}
      {formData.images.length > 0 && (
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          <ImageIcon className="h-4 w-4 text-primary" /> باقي الصور (Gallery)
        </Label>
        <p className="text-xs text-muted-foreground">
          كل صورة ليها إطار خاص بيها — لما العميل يختار الإطار هتظهر صورته المناسبة تلقائياً.
        </p>

        {formData.images.length > 1 && (
          <div className="flex flex-col gap-3 mb-2">
            {formData.images.map((entry, index) => index === 0 ? null : (
              <div key={index} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                background: 'rgba(0,0,0,0.02)', border: '1.5px solid #e5e7eb',
                borderRadius: 8, padding: '8px 10px',
              }}>
                <img
                  src={entry.url}
                  alt={`صورة ${index + 1}`}
                  style={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 5, border: '2px solid #ddd', flexShrink: 0 }}
                  onError={(e) => { (e.target as HTMLImageElement).style.background = '#f0f0f0' }}
                />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Frame size={13} style={{ color: '#C9A84C', flexShrink: 0 }} />
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#555' }}>الإطار الخاص بهذه الصورة:</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {availableFrames.map(frame => (
                      <button
                        key={frame.id}
                        type="button"
                        onClick={() => updateImageFrame(index, frame.id)}
                        style={{
                          padding: '3px 10px', borderRadius: 5, fontSize: 11, cursor: 'pointer',
                          border: entry.frameId === frame.id ? '2px solid #C9A84C' : '1.5px solid #ddd',
                          background: entry.frameId === frame.id ? 'rgba(201,168,76,0.13)' : '#fff',
                          fontWeight: entry.frameId === frame.id ? 700 : 400,
                          color: entry.frameId === frame.id ? '#0A1729' : '#555',
                          transition: 'all 0.15s',
                        }}
                      >
                        {frame.nameAr}
                      </button>
                    ))}
                  </div>
                  <span style={{ fontSize: 10, color: '#aaa', direction: 'ltr', textAlign: 'left' }}>
                    {entry.url.length > 50 ? entry.url.slice(0, 50) + '...' : entry.url}
                  </span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flexShrink: 0 }}>
                  <button type="button" onClick={() => makePrimary(index)} style={{ background: '#0A1729', color: '#C9A84C', border: 'none', borderRadius: 5, fontSize: 10, fontWeight: 700, padding: '3px 8px', cursor: 'pointer', whiteSpace: 'nowrap' }}>↑ اجعلها رئيسية</button>
                  <button type="button" onClick={() => removeImage(index)} style={{ background: '#dc2626', color: '#fff', border: 'none', borderRadius: 5, fontSize: 10, fontWeight: 700, padding: '3px 8px', cursor: 'pointer' }}>حذف</button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div style={{ background: '#f9f9f9', borderRadius: 8, padding: 10, border: '1.5px dashed #ddd' }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: '#555', marginBottom: 8 }}>➕ أضف صور إضافية (زوايا / إطارات تانية)</p>

          {/* ✅ رفع أكتر من صورة من الجهاز مرة واحدة */}
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <input
              type="file"
              id="product-image-upload"
              accept="image/*"
              multiple
              onChange={handleFileUpload}
              disabled={uploading}
              style={{ display: 'none' }}
            />
            <label
              htmlFor="product-image-upload"
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '8px 16px', borderRadius: 6,
                cursor: uploading ? 'not-allowed' : 'pointer',
                background: uploading ? '#e5e7eb' : '#0A1729',
                color: uploading ? '#9ca3af' : '#C9A84C',
                fontSize: 13, fontWeight: 600,
                transition: 'opacity 0.15s',
              }}
            >
              {uploading ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> جاري الرفع...
                </>
              ) : (
                <>
                  <Upload size={14} /> رفع صور من الجهاز
                </>
              )}
            </label>
            <span style={{ fontSize: 11, color: '#9ca3af' }}>تقدر تختار أكتر من صورة مرة واحدة — أو الصق رابط جاهز في الخانة تحت</span>
          </div>

          <div className="flex gap-2 mb-2">
            <Input
              value={formData.newImageUrl}
              onChange={(e) => setFormData({ ...formData, newImageUrl: e.target.value })}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addImage() } }}
              placeholder="https://... (رابط الصورة)"
              dir="ltr"
              className="text-left flex-1"
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 12, color: '#666', flexShrink: 0 }}>إطارها:</span>
            {availableFrames.map(frame => (
              <button
                key={frame.id}
                type="button"
                onClick={() => setFormData({ ...formData, newImageFrameId: frame.id })}
                style={{
                  padding: '3px 10px', borderRadius: 5, fontSize: 11, cursor: 'pointer',
                  border: formData.newImageFrameId === frame.id ? '2px solid #C9A84C' : '1.5px solid #ddd',
                  background: formData.newImageFrameId === frame.id ? 'rgba(201,168,76,0.13)' : '#fff',
                  fontWeight: formData.newImageFrameId === frame.id ? 700 : 400,
                  color: formData.newImageFrameId === frame.id ? '#0A1729' : '#555',
                  transition: 'all 0.15s',
                }}
              >
                {frame.nameAr}
              </button>
            ))}
            <Button type="button" variant="outline" onClick={addImage} disabled={!formData.newImageUrl.trim()} style={{ marginRight: 'auto' }}>
              <Plus className="h-4 w-4 ml-1" /> إضافة
            </Button>
          </div>
        </div>

      </div>
      )}

      {/* خيارات الإطار للعميل */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          <Frame className="h-4 w-4 text-primary" /> خيارات الإطار للعميل
        </Label>
        <p className="text-xs text-muted-foreground">
          الإطارات دي بتتحدد تلقائياً من الصور اللي أضفتها.
        </p>
        {framesFromImages.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {framesFromImages.map(frame => (
              <div
                key={frame.id}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '6px 12px', borderRadius: 8,
                  border: '1.5px solid #C9A84C',
                  background: 'rgba(201,168,76,0.08)',
                }}
              >
                <Frame size={13} style={{ color: '#C9A84C' }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: '#0A1729' }}>{frame.nameAr}</span>
                {frame.priceModifier > 0 && (
                  <span style={{ fontSize: 11, color: '#C9A84C', fontWeight: 700 }}>
                    + {frame.priceModifier.toLocaleString('ar-EG')} ج.م
                  </span>
                )}
                {frame.priceModifier === 0 && (
                  <span style={{ fontSize: 11, color: '#6b7280' }}>مجاناً</span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground italic">
            لم تُضَف صور بعد — أضف صور وحدد لكل صورة إطارها لتظهر الخيارات هنا تلقائياً.
          </p>
        )}
      </div>

      {/* لون البرواز */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          <Frame className="h-4 w-4 text-primary" /> لون برواز الصورة (للعرض في القائمة)
        </Label>
        <div className="flex flex-wrap gap-3">
          {FRAME_COLORS.map((fc) => (
            <button key={fc.id} type="button" onClick={() => setFormData({ ...formData, frameColor: fc.id })} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '8px 12px', borderRadius: 8, border: formData.frameColor === fc.id ? '2px solid #C9A84C' : '2px solid transparent', background: formData.frameColor === fc.id ? 'rgba(201,168,76,0.1)' : 'transparent', cursor: 'pointer', transition: 'all 0.2s' }}>
              <div style={{ width: 36, height: 36, borderRadius: 4, background: fc.id === 'none' ? '#f5f5f5' : fc.color, border: fc.border, position: 'relative', overflow: 'hidden' }}>
                {fc.id === 'none' && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, color: '#ccc' }}>✕</div>}
              </div>
              <span style={{ fontSize: 11, color: '#555', whiteSpace: 'nowrap' }}>{fc.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ألوان اللوحة */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          🎨 ألوان اللوحة (للفلترة في المتجر)
        </Label>
        <p className="text-xs text-muted-foreground">
          اختر كل الألوان الموجودة في اللوحة.
        </p>
        <div className="flex flex-wrap gap-3">
          {PAINTING_COLORS.map((c) => {
            const isSelected = formData.selectedColorIds.includes(c.id)
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleColor(c.id)}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                  padding: '8px 10px', borderRadius: 8,
                  border: isSelected ? '2px solid #C9A84C' : '2px solid transparent',
                  background: isSelected ? 'rgba(201,168,76,0.1)' : 'transparent',
                  cursor: 'pointer', transition: 'all 0.2s',
                }}
              >
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: c.hex, border: '2px solid rgba(0,0,0,0.15)' }} />
                <span style={{ fontSize: 11, color: '#555', whiteSpace: 'nowrap' }}>{c.label}</span>
              </button>
            )
          })}
        </div>
        {formData.selectedColorIds.length === 0 && (
          <p className="text-xs text-muted-foreground">لم يتم اختيار أي لون بعد (اختياري).</p>
        )}
      </div>

      {/* اسم الفنان */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>اسم الفنان (عربي)</Label>
          <Input
            value={formData.artistAr}
            onChange={(e) => setFormData({ ...formData, artistAr: e.target.value })}
            placeholder="عائشه اكرامي"
            list="dl-artist-ar"
          />
        </div>
        <div className="space-y-2">
          <Label>اسم الفنان (إنجليزي)</Label>
          <Input
            value={formData.artist}
            onChange={(e) => setFormData({ ...formData, artist: e.target.value })}
            placeholder="Aisha Ekramy"
            dir="ltr"
            className="text-left"
            list="dl-artist-en"
          />
        </div>
      </div>

      {/* الحجم والوسيط */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>الحجم الأساسي</Label>
          <Input
            value={formData.sizeAr}
            onChange={(e) => setFormData({ ...formData, sizeAr: e.target.value })}
            placeholder="٨٠×١٢٠ سم"
            list="dl-size"
          />
        </div>
        <div className="space-y-2">
          <Label>الوسيط</Label>
          <Input
            value={formData.mediumAr}
            onChange={(e) => setFormData({ ...formData, mediumAr: e.target.value })}
            placeholder="زيت على قماش"
            list="dl-medium"
          />
        </div>
      </div>

      {/* الوصف */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          الوصف (عربي)
        </Label>

        {/* شريط تنسيق الوصف */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, background: '#f9f9f9', border: '1.5px dashed #ddd', borderRadius: 8, padding: 10 }}>

          {/* حجم الخط */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: '#666' }}>الحجم:</span>
            <select
              value={formData.descriptionFontSize}
              onChange={(e) => setFormData({ ...formData, descriptionFontSize: e.target.value })}
              style={{ fontSize: 12, padding: '4px 8px', borderRadius: 5, border: '1.5px solid #ddd', background: '#fff' }}
            >
              {DESCRIPTION_FONT_SIZES.map(s => (
                <option key={s.id} value={s.id}>{s.label} ({s.id}px)</option>
              ))}
            </select>
          </div>

          {/* لون الخط */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: '#666' }}>اللون:</span>
            {DESCRIPTION_COLORS.map(c => (
              <button
                key={c.id}
                type="button"
                title={c.label}
                onClick={() => setFormData({ ...formData, descriptionColor: c.id })}
                style={{
                  width: 22, height: 22, borderRadius: '50%', background: c.id,
                  border: formData.descriptionColor === c.id ? '2.5px solid #C9A84C' : '1.5px solid #ddd',
                  cursor: 'pointer', flexShrink: 0,
                }}
              />
            ))}
            <input
              type="color"
              value={formData.descriptionColor}
              onChange={(e) => setFormData({ ...formData, descriptionColor: e.target.value })}
              style={{ width: 26, height: 22, padding: 0, border: '1.5px solid #ddd', borderRadius: 5, cursor: 'pointer' }}
              title="لون مخصص"
            />
          </div>

          {/* المحاذاة */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 11, color: '#666' }}>المحاذاة:</span>
            {[
              { id: 'right' as const, icon: AlignRight },
              { id: 'center' as const, icon: AlignCenter },
              { id: 'justify' as const, icon: AlignJustify },
            ].map(({ id, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setFormData({ ...formData, descriptionAlign: id })}
                style={{
                  width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: 5, cursor: 'pointer',
                  border: formData.descriptionAlign === id ? '2px solid #C9A84C' : '1.5px solid #ddd',
                  background: formData.descriptionAlign === id ? 'rgba(201,168,76,0.13)' : '#fff',
                }}
              >
                <Icon size={13} style={{ color: formData.descriptionAlign === id ? '#0A1729' : '#888' }} />
              </button>
            ))}
          </div>

          {/* خط عريض */}
          <button
            type="button"
            onClick={() => setFormData({ ...formData, descriptionBold: !formData.descriptionBold })}
            style={{
              width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRadius: 5, cursor: 'pointer',
              border: formData.descriptionBold ? '2px solid #C9A84C' : '1.5px solid #ddd',
              background: formData.descriptionBold ? 'rgba(201,168,76,0.13)' : '#fff',
            }}
            title="خط عريض"
          >
            <Bold size={13} style={{ color: formData.descriptionBold ? '#0A1729' : '#888' }} />
          </button>
        </div>

        <Textarea
          value={formData.descriptionAr}
          onChange={(e) => setFormData({ ...formData, descriptionAr: e.target.value })}
          placeholder="وصف اللوحة..."
          rows={5}
        />

        {/* معاينة حية */}
        <div>
          <Label style={{ fontSize: 11, color: '#6b7280' }}>معاينة كما ستظهر في صفحة المنتج:</Label>
          <div style={{ background: '#fff', border: '1.5px solid #e5e7eb', borderRadius: 8, padding: 14, marginTop: 4 }}>
            {formData.descriptionAr ? (
              <p
                style={{
                  whiteSpace: 'pre-wrap',
                  fontSize: `${formData.descriptionFontSize}px`,
                  color: formData.descriptionColor,
                  textAlign: formData.descriptionAlign,
                  fontWeight: formData.descriptionBold ? 700 : 400,
                  lineHeight: 1.7,
                  margin: 0,
                }}
              >
                {formData.descriptionAr}
              </p>
            ) : (
              <p style={{ fontSize: 13, color: '#9ca3af', margin: 0 }}>اكتب الوصف بالأعلى لمعاينته هنا...</p>
            )}
          </div>
        </div>
      </div>

      {/* ✅ تابات قصة اللوحة — الأدمن بيتحكم في أسماء التابات ومحتواها */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          <LayoutList className="h-4 w-4 text-primary" /> تابات قسم "قصة اللوحة"
        </Label>
        <p className="text-xs text-muted-foreground">
          قسّم الوصف لتابات (مثلاً: القصة، المواصفات، التغليف). حدد اسم كل تاب ومحتواه. لو سيبتها فاضية هيظهر "الوصف" بالأعلى زي الأول من غير تابات.
          التنسيق (حجم الخط واللون والمحاذاة) هو نفس تنسيق الوصف بالأعلى. ولو عاوز تنسّق كلمة معينة لوحدها: حددها من النص وغيّر نوع الخط أو الحجم أو اللون من الشريط اللي تحت الحقل.
        </p>

        {(formData.storyTabs || []).map((tab, idx, arr) => {
          const update = (patch: Partial<StoryTab>) =>
            setFormData({ ...formData, storyTabs: arr.map(t => (t.id === tab.id ? { ...t, ...patch } : t)) })
          const move = (dir: -1 | 1) => {
            const next = [...arr]
            const j = idx + dir
            if (j < 0 || j >= next.length) return
            ;[next[idx], next[j]] = [next[j], next[idx]]
            setFormData({ ...formData, storyTabs: next })
          }
          return (
            <div key={tab.id} className="space-y-2 rounded-md border bg-background p-3">
              <div className="flex items-center gap-2">
                <Input
                  value={tab.title}
                  onChange={(e) => update({ title: e.target.value })}
                  placeholder={`اسم التاب ${idx + 1} (مثلاً: المواصفات)`}
                  className="flex-1 font-semibold"
                />
                <Button type="button" variant="outline" size="icon" disabled={idx === 0} onClick={() => move(-1)} title="تحريك لأعلى (يمين)">
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button type="button" variant="outline" size="icon" disabled={idx === arr.length - 1} onClick={() => move(1)} title="تحريك لأسفل (يسار)">
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button
                  type="button" variant="outline" size="icon" title="حذف التاب"
                  className="text-destructive hover:text-destructive"
                  onClick={() => setFormData({ ...formData, storyTabs: arr.filter(t => t.id !== tab.id) })}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              {/* تنسيق اسم التاب */}
              <div className="flex flex-wrap items-center gap-2 rounded-md bg-muted/50 p-2 text-xs">
                <span className="font-semibold">شكل الاسم:</span>
                <select value={tab.titleFont || ''} onChange={(e) => update({ titleFont: e.target.value })} className="rounded border bg-background px-2 py-1">
                  {STORY_FONTS.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
                </select>
                <select value={tab.titleSize || ''} onChange={(e) => update({ titleSize: e.target.value ? Number(e.target.value) : undefined })} className="rounded border bg-background px-2 py-1">
                  <option value="">الحجم الافتراضي</option>
                  {STORY_SIZES.map(n => <option key={n} value={n}>{n}px</option>)}
                </select>
                <input type="color" value={tab.titleColor || '#0A1729'} onChange={(e) => update({ titleColor: e.target.value })} className="h-6 w-7 cursor-pointer rounded border p-0" title="لون الاسم" />
                <button type="button" onClick={() => update({ titleBold: !tab.titleBold })} className={`flex h-6 w-6 items-center justify-center rounded border ${tab.titleBold ? 'border-primary bg-primary/10' : 'bg-background'}`} title="عريض">
                  <Bold className="h-3 w-3" />
                </button>
                {(tab.titleFont || tab.titleSize || tab.titleColor || tab.titleBold) && (
                  <button type="button" className="text-muted-foreground underline" onClick={() => update({ titleFont: undefined, titleSize: undefined, titleColor: undefined, titleBold: undefined })}>إعادة ضبط</button>
                )}
              </div>

              {/* تنسيق محتوى التاب */}
              <div className="flex flex-wrap items-center gap-2 rounded-md bg-muted/50 p-2 text-xs">
                <span className="font-semibold">شكل النص:</span>
                <select value={tab.font || ''} onChange={(e) => update({ font: e.target.value })} className="rounded border bg-background px-2 py-1">
                  {STORY_FONTS.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
                </select>
                <select value={tab.size || ''} onChange={(e) => update({ size: e.target.value ? Number(e.target.value) : undefined })} className="rounded border bg-background px-2 py-1">
                  <option value="">الحجم الافتراضي</option>
                  {STORY_SIZES.map(n => <option key={n} value={n}>{n}px</option>)}
                </select>
                <select value={tab.lineHeight || ''} onChange={(e) => update({ lineHeight: e.target.value ? Number(e.target.value) : undefined })} className="rounded border bg-background px-2 py-1" title="المسافة بين السطور">
                  <option value="">تباعد السطور</option>
                  {[1.3, 1.5, 1.7, 2, 2.3].map(n => <option key={n} value={n}>{n}</option>)}
                </select>
                <input type="color" value={tab.color || formData.descriptionColor || '#4b5563'} onChange={(e) => update({ color: e.target.value })} className="h-6 w-7 cursor-pointer rounded border p-0" title="لون النص" />
                {([['right', AlignRight], ['center', AlignCenter], ['justify', AlignJustify]] as const).map(([id, Icon]) => (
                  <button key={id} type="button" onClick={() => update({ align: id })} className={`flex h-6 w-6 items-center justify-center rounded border ${(tab.align || formData.descriptionAlign) === id ? 'border-primary bg-primary/10' : 'bg-background'}`}>
                    <Icon className="h-3 w-3" />
                  </button>
                ))}
                <button type="button" onClick={() => update({ bold: !(tab.bold ?? formData.descriptionBold) })} className={`flex h-6 w-6 items-center justify-center rounded border ${(tab.bold ?? formData.descriptionBold) ? 'border-primary bg-primary/10' : 'bg-background'}`} title="عريض">
                  <Bold className="h-3 w-3" />
                </button>
                <button type="button" onClick={() => update({ italic: !tab.italic })} className={`flex h-6 w-6 items-center justify-center rounded border italic ${tab.italic ? 'border-primary bg-primary/10' : 'bg-background'}`} title="مائل">I</button>
                {(tab.font || tab.size || tab.color || tab.align || tab.lineHeight || tab.bold !== undefined || tab.italic) && (
                  <button type="button" className="text-muted-foreground underline" onClick={() => update({ font: undefined, size: undefined, color: undefined, align: undefined, lineHeight: undefined, bold: undefined, italic: undefined })}>إعادة ضبط</button>
                )}
              </div>

              {/* نوع التاب */}
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold">نوع المحتوى:</span>
                {([['text', 'نص حر'], ['specs', 'جدول مواصفات']] as const).map(([id, label]) => (
                  <button
                    key={id} type="button"
                    onClick={() => update({
                      type: id,
                      rows: id === 'specs' && !(tab.rows && tab.rows.length)
                        ? [{ label: 'النوع', value: '' }, { label: 'الأبعاد', value: '' }, { label: 'الخامة', value: '' }]
                        : tab.rows,
                    })}
                    className={`rounded-full border px-3 py-1 ${(tab.type || 'text') === id ? 'border-primary bg-primary/10 font-semibold' : 'bg-background'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {tab.type === 'specs' ? (
                <div className="space-y-2">
                  {(tab.rows || []).map((row, ri) => (
                    <div key={ri} className="flex items-center gap-2">
                      <div className="w-2/5">
                        <StyledTextField
                          multiline={false} fonts={STORY_FONTS} sizes={STORY_SIZES}
                          value={row.label} spans={tab.spans} placeholder="الاسم (مثلاً: الأبعاد)" className="font-semibold"
                          onChange={(v, sp) => update({ spans: sp, rows: (tab.rows || []).map((r, i) => (i === ri ? { ...r, label: v } : r)) })}
                        />
                      </div>
                      <div className="flex-1">
                        <StyledTextField
                          multiline={false} fonts={STORY_FONTS} sizes={STORY_SIZES}
                          value={row.value} spans={tab.spans} placeholder="القيمة (مثلاً: ٤٠ × ٥٠ سم)"
                          onChange={(v, sp) => update({ spans: sp, rows: (tab.rows || []).map((r, i) => (i === ri ? { ...r, value: v } : r)) })}
                        />
                      </div>
                      <Button type="button" variant="outline" size="icon" className="text-destructive hover:text-destructive"
                        onClick={() => update({ rows: (tab.rows || []).filter((_, i) => i !== ri) })}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={() => update({ rows: [...(tab.rows || []), { label: '', value: '' }] })}>
                    <Plus className="h-4 w-4 ml-1" /> إضافة صف
                  </Button>
                </div>
              ) : (
                <StyledTextField
                  fonts={STORY_FONTS} sizes={STORY_SIZES}
                  value={tab.content} spans={tab.spans}
                  placeholder="محتوى التاب... حدد أي كلمة من النص وغيّر خطها أو حجمها أو لونها"
                  rows={5}
                  baseStyle={{
                    fontFamily: tab.font || undefined,
                    fontSize: tab.size ? `${tab.size}px` : undefined,
                    color: tab.color || undefined,
                    textAlign: tab.align || undefined,
                    fontWeight: (tab.bold ?? formData.descriptionBold) ? 700 : 400,
                    fontStyle: tab.italic ? 'italic' : undefined,
                  }}
                  onChange={(v, sp) => update({ content: v, spans: sp })}
                />
              )}
            </div>
          )
        })}

        {/* نسخ التابات من لوحة تانية */}
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-dashed p-2 text-xs">
          <span className="font-semibold">نسخ التابات من لوحة:</span>
          <select value={copyFromId} onChange={(e) => setCopyFromId(e.target.value)} className="min-w-[160px] flex-1 rounded border bg-background px-2 py-1">
            <option value="">اختر لوحة...</option>
            {otherProducts
              .filter(p => Array.isArray(p.story_tabs) && p.story_tabs.length > 0)
              .map(p => <option key={p.id} value={p.id}>{p.title_ar} ({p.story_tabs!.length} تابات)</option>)}
          </select>
          <Button
            type="button" size="sm" variant="outline" disabled={!copyFromId}
            onClick={() => {
              const src = otherProducts.find(p => p.id === copyFromId)
              if (!src?.story_tabs?.length) return
              if ((formData.storyTabs || []).length > 0 && !window.confirm('هيتم استبدال التابات الحالية بالتابات المنسوخة. متأكد؟')) return
              setFormData({ ...formData, storyTabs: src.story_tabs.map(t => ({ ...t, id: newStoryTabId(), rows: t.rows?.map(r => ({ ...r })), spans: t.spans ? JSON.parse(JSON.stringify(t.spans)) : undefined })) })
              setCopyFromId('')
              toast.success('تم نسخ التابات — عدّل اللي محتاجه واحفظ')
            }}
          >
            نسخ
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button" variant="outline" size="sm"
            onClick={() => setFormData({ ...formData, storyTabs: [...(formData.storyTabs || []), { id: newStoryTabId(), title: '', content: '' }] })}
          >
            <Plus className="h-4 w-4 ml-1" /> إضافة تاب
          </Button>
          {(formData.storyTabs || []).length === 0 && (
            <Button
              type="button" variant="outline" size="sm"
              onClick={() => setFormData({
                ...formData,
                storyTabs: [
                  { id: newStoryTabId(), title: 'قصة اللوحة', content: formData.descriptionAr || '' },
                  { id: newStoryTabId(), title: 'المواصفات', content: '' },
                ],
              })}
            >
              ابدأ بتابين جاهزين (القصة + المواصفات)
            </Button>
          )}
        </div>
      </div>

      {/* نبذة الفنان */}
      <div className="space-y-2">
        <Label>نبذة عن الفنان (عربي)</Label>
        <Input
          value={formData.artistBioAr}
          onChange={(e) => setFormData({ ...formData, artistBioAr: e.target.value })}
          placeholder="نبذة عن الفنان..."
          list="dl-bio"
        />
      </div>

      {/* ✅ الأحجام المتاحة — أصبحت اختيارية وقابلة للإدارة من Supabase */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          <Ruler className="h-4 w-4 text-primary" /> الأحجام المتاحة (اختياري)
        </Label>
        <p className="text-xs text-muted-foreground">
          اختياري — حدد الأحجام اللي هتكون متاحة للعميل يختار منها لهذه اللوحة، أو سيبها فاضية لو مفيش خيارات حجم.
        </p>
        {availableSizes.length > 0 ? (
          <div className="grid grid-cols-2 gap-2">
            {availableSizes.map((size) => (
              <div
                key={size.id}
                className={`flex items-center gap-2 p-2 rounded-md border cursor-pointer transition-colors ${formData.selectedSizeIds.includes(size.id) ? 'border-primary bg-primary/5' : 'border-border'}`}
                onClick={() => toggleSize(size.id)}
              >
                <Checkbox checked={formData.selectedSizeIds.includes(size.id)} onCheckedChange={() => toggleSize(size.id)} />
                <div className="flex-1">
                  <p className="text-sm font-medium">{size.dimensions_ar}</p>
                  <p className="text-xs text-muted-foreground">
                    {size.price_modifier === 0 ? 'السعر الأساسي' : `+ ${size.price_modifier.toLocaleString('ar-EG')} ج.م`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground italic">
            لا توجد أحجام مضافة بعد — استخدم زر &quot;إدارة الأحجام&quot; بالأعلى لإضافة أحجام.
          </p>
        )}
        {availableSizes.length > 0 && formData.selectedSizeIds.length === 0 && (
          <p className="text-xs text-muted-foreground">لم يتم اختيار أي حجم بعد (اختياري تماماً).</p>
        )}
      </div>

      {/* مميز + مضاف حديثاً */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Switch
            id="featured"
            checked={formData.featured}
            onCheckedChange={(checked) => setFormData({ ...formData, featured: checked })}
          />
          <Label htmlFor="featured">منتج مميز</Label>
        </div>

        <div className="flex items-center gap-2">
          <Switch
            id="isNew"
            checked={formData.isNew}
            onCheckedChange={(checked) => setFormData({ ...formData, isNew: checked })}
          />
          <Label htmlFor="isNew" className="flex items-center gap-2">
            مضاف حديثاً
            <span style={{
              fontSize: 10, background: '#0A1729', color: '#C9A84C',
              padding: '2px 7px', borderRadius: 4, fontWeight: 700, letterSpacing: 1,
            }}>NEW</span>
          </Label>
        </div>

        <div className="flex items-center gap-2">
          <Switch
            id="isOffer"
            checked={formData.isOffer}
            onCheckedChange={(checked) => setFormData({ ...formData, isOffer: checked })}
          />
          <Label htmlFor="isOffer" className="flex items-center gap-2">
            المنتج ده جزء من عرض
            <span style={{
              fontSize: 10, background: '#dc2626', color: '#fff',
              padding: '2px 7px', borderRadius: 4, fontWeight: 700, letterSpacing: 1,
            }}>عرض</span>
          </Label>
        </div>
        {formData.isOffer && (
          <p className="text-xs text-muted-foreground pr-9">
            هيظهر المنتج في صفحة إدارة &quot;عروض وبانر الرئيسية&quot; عشان تقدر تختاره يظهر في البانر المتحرك بالصفحة الرئيسية.
          </p>
        )}
      </div>

      {/* ⏳ عداد انتهاء العرض */}
      <div className="space-y-2 border rounded-lg p-4 bg-muted/30">
        <Label className="text-base font-semibold">⏳ عداد انتهاء العرض (اختياري)</Label>
        <p className="text-xs text-muted-foreground">
          لو حددت وقت، هيظهر عداد تنازلي على كارت اللوحة وفي صفحتها لكل العملاء، ويختفي لوحده لما الوقت يخلص.
          سيبه فاضي لو مش عاوز عداد.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="datetime-local" dir="ltr" className="w-[210px]"
            value={formData.offerEndsAt}
            onChange={(e) => setFormData({ ...formData, offerEndsAt: e.target.value })}
          />
          {[24, 48, 72].map(h => (
            <Button
              key={h} type="button" variant="outline" size="sm"
              onClick={() => setFormData({ ...formData, offerEndsAt: toLocalInput(new Date(Date.now() + h * 3600_000).toISOString()) })}
            >
              بعد {h} ساعة
            </Button>
          ))}
          {formData.offerEndsAt && (
            <Button type="button" variant="ghost" size="sm" className="text-destructive"
              onClick={() => setFormData({ ...formData, offerEndsAt: '' })}>
              مسح العداد
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          أزرار &quot;بعد 24 ساعة&quot; بتحسب الوقت من لحظة الضغط وتثبّته (مش بيتجدد لكل زائر).
        </p>
      </div>

      {/* 🔎 SEO — ظهور اللوحة في محركات البحث */}
      <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
        <Label className="flex items-center gap-2 text-base font-semibold">
          <Search className="h-4 w-4 text-primary" /> SEO — ظهور اللوحة في جوجل (اختياري)
        </Label>
        <p className="text-xs text-muted-foreground">
          لو سيبت أي حقل فاضي، الموقع بيستخدم اسم اللوحة ووصفها تلقائي.
        </p>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-sm">عنوان البحث</Label>
            <span className={`text-xs ${formData.seoTitle.length > 60 ? 'text-destructive' : 'text-muted-foreground'}`}>
              {formData.seoTitle.length}/60
            </span>
          </div>
          <Input
            value={formData.seoTitle}
            onChange={(e) => setFormData({ ...formData, seoTitle: e.target.value })}
            placeholder="مثال: لوحة غروب الصحراء — لوحة كانفاس مرسومة يدوياً"
          />
          <p className="text-[11px] text-muted-foreground">
            الأفضل لحد 60 حرف. بيتضاف &quot;| Opal Gallery&quot; في الآخر تلقائي.
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-sm">وصف البحث</Label>
            <span className={`text-xs ${formData.seoDescription.length > 160 ? 'text-destructive' : 'text-muted-foreground'}`}>
              {formData.seoDescription.length}/160
            </span>
          </div>
          <Textarea
            rows={3}
            value={formData.seoDescription}
            onChange={(e) => setFormData({ ...formData, seoDescription: e.target.value })}
            placeholder="جملتين تشرح فيهم اللوحة وليه العميل يشتريها (مقاسها، خامتها، الفنان...)"
          />
          <p className="text-[11px] text-muted-foreground">الأفضل بين 120 و160 حرف عشان ما يتقطعش في نتائج جوجل.</p>
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm">كلمات مفتاحية</Label>
          <Input
            value={formData.seoKeywords}
            onChange={(e) => setFormData({ ...formData, seoKeywords: e.target.value })}
            placeholder="لوحات كانفاس، ديكور مودرن، لوحة صحراء (افصل بفاصلة)"
          />
          <p className="text-[11px] text-muted-foreground">
            جوجل مابيعتمدش عليها في الترتيب، لكن بتتحط في بيانات الصفحة لمحركات البحث التانية. الأهم هو العنوان والوصف.
          </p>
        </div>

        {/* معاينة شكل النتيجة في جوجل */}
        <div className="rounded-md border bg-background p-3" dir="rtl">
          <span className="mb-1 block text-[11px] text-muted-foreground">معاينة شكل النتيجة في جوجل:</span>
          <p className="text-[13px] text-muted-foreground" dir="ltr" style={{ textAlign: 'right' }}>موقعك › shop</p>
          <p className="text-lg leading-snug" style={{ color: '#1a0dab' }}>
            {(formData.seoTitle.trim() || formData.titleAr || 'اسم اللوحة').slice(0, 70)}
            {formData.seoTitle.toLowerCase().includes('opal') ? '' : ' | Opal Gallery'}
          </p>
          <p className="text-sm text-muted-foreground">
            {(formData.seoDescription.trim() || formData.descriptionAr || 'وصف اللوحة يظهر هنا...').slice(0, 160)}
          </p>
        </div>
      </div>

      <DialogFooter>
        <Button onClick={onSubmit}>{submitLabel}</Button>
      </DialogFooter>
    </div>
  )
}

// ================================================================
// Main Page
// ================================================================
export default function AdminProductsPage() {
  const [products, setProducts] = useState<SupabaseProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  // ⏳ عداد لكل اللوح مرة واحدة
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulkEndsAt, setBulkEndsAt] = useState('')
  const [bulkScope, setBulkScope] = useState<'all' | 'in_stock' | 'offers'>('all')
  const [bulkSaving, setBulkSaving] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<SupabaseProduct | null>(null)

  const [availableFrames, setAvailableFrames] = useState<FramingOption[]>(DEFAULT_FRAMING)
  const [supabaseFrames, setSupabaseFrames] = useState<SupabaseFrame[]>([])
  const [framingManagerOpen, setFramingManagerOpen] = useState(false)

  // ✅ جديد — حالة الأحجام
  const [availableSizes, setAvailableSizes] = useState<SupabaseSize[]>([])
  const [sizesManagerOpen, setSizesManagerOpen] = useState(false)

  const [suggestions, setSuggestions] = useState<AutocompleteSuggestions>({
    artists: [], artistsAr: [], categories: [], mediums: [], sizes: [], prices: [], bios: [],
  })

  // ✅ selectedSizeIds بقت فاضية بشكل افتراضي (اختياري تماماً)
  const getInitialFormData = (): ProductFormData => ({
    title: '', titleAr: '', subtitle: '', price: '', oldPrice: '', discountPercentage: '',
    description: '', descriptionAr: '',
    descriptionFontSize: '15', descriptionColor: '#4b5563', descriptionAlign: 'right', descriptionBold: false,
    image: '', images: [],
    newImageUrl: '', newImageFrameId: availableFrames[0]?.id || 'none',
    stock: '', category: '', artist: '', artistAr: '', artistBio: '', artistBioAr: '',
    size: '', sizeAr: '', medium: '', mediumAr: '',
    year: new Date().getFullYear().toString(), featured: false,
    isNew: false,
    isOffer: false,
    offerEndsAt: '',
    seoTitle: '', seoDescription: '', seoKeywords: '',
    frameColor: 'none',
    selectedSizeIds: [], // ✅ فاضية افتراضياً — مش إجباري
    selectedColorIds: [],
    artistInspirationAr: '', paintingStory: '', paintingStoryAr: '',
    storyTabs: [],
  })

  const [formData, setFormData] = useState<ProductFormData>(getInitialFormData())

  const fetchFrames = async () => {
    const { data, error } = await supabase
      .from('framing_options')
      .select('*')
      .order('sort_order', { ascending: true })

    if (error || !data || data.length === 0) {
      setAvailableFrames(DEFAULT_FRAMING)
      setSupabaseFrames([])
      return
    }

    setSupabaseFrames(data)
    const mapped: FramingOption[] = data
      .filter((f: SupabaseFrame) => f.is_active)
      .map((f: SupabaseFrame) => ({
        id: f.id,
        name: f.name_en || f.name_ar,
        nameAr: f.name_ar,
        priceModifier: f.price_modifier ?? 0,
      }))
    setAvailableFrames(mapped.length > 0 ? mapped : DEFAULT_FRAMING)
  }

  // ✅ جديد — جلب الأحجام من Supabase
  const fetchSizes = async () => {
    const { data, error } = await supabase
      .from('size_options')
      .select('*')
      .order('sort_order', { ascending: true })

    if (error || !data) {
      setAvailableSizes([])
      return
    }

    setAvailableSizes(data.filter((s: SupabaseSize) => s.is_active))
  }

  const fetchProducts = async () => {
    const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: false })
    if (error) { toast.error('فشل تحميل المنتجات: ' + error.message); return }
    const prods = data || []
    setProducts(prods)

    const unique = (arr: (string | null | undefined)[]) =>
      [...new Set(arr.filter(Boolean) as string[])].sort()

    setSuggestions({
      artists:    unique(prods.map(p => p.artist)),
      artistsAr:  unique(prods.map(p => p.artist_ar)),
      categories: unique(prods.map(p => p.category_ar || p.category)),
      mediums:    unique(prods.map(p => p.medium_ar || p.medium)),
      sizes:      unique(prods.map(p => p.size_ar || p.size)),
      prices:     unique(prods.map(p => p.old_price?.toString() || p.price?.toString())),
      bios:       unique(prods.map(p => p.artist_bio_ar || p.artist_bio)),
    })

    setLoading(false)
  }

  useEffect(() => {
    fetchFrames()
    fetchSizes() // ✅ جديد
    fetchProducts()
  }, [])

  // ⏳ تطبيق (أو مسح) العداد على مجموعة لوح مرة واحدة
  const applyBulkCountdown = async (clear: boolean) => {
    const targets = products.filter(p =>
      bulkScope === 'in_stock' ? p.stock > 0 : bulkScope === 'offers' ? p.is_offer : true,
    )
    if (targets.length === 0) { toast.error('مفيش لوح مطابقة للاختيار ده'); return }
    if (!clear) {
      if (!bulkEndsAt) { toast.error('حدد وقت الانتهاء الأول'); return }
      if (new Date(bulkEndsAt).getTime() <= Date.now()) { toast.error('وقت الانتهاء لازم يكون في المستقبل'); return }
    }
    const msg = clear
      ? `هيتم مسح العداد من ${targets.length} لوحة. متأكد؟`
      : `هيتم تطبيق العداد على ${targets.length} لوحة (هيستبدل أي عداد موجود). متأكد؟`
    if (!window.confirm(msg)) return

    setBulkSaving(true)
    const iso = clear ? null : new Date(bulkEndsAt).toISOString()
    const { error } = await supabase
      .from('products')
      .update({ offer_ends_at: iso })
      .in('id', targets.map(p => p.id))
    setBulkSaving(false)
    if (error) { toast.error('فشل تطبيق العداد: ' + error.message); return }
    toast.success(clear ? `تم مسح العداد من ${targets.length} لوحة` : `تم تطبيق العداد على ${targets.length} لوحة`)
    await fetchProducts()
    setBulkOpen(false)
  }

  const filteredProducts = products.filter(p =>
    p.title_ar?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.artist_ar?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.category?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(price)

  const resetForm = () => setFormData(getInitialFormData())

  const buildSupabasePayload = () => {
    const availableFrameIds = [...new Set(
      formData.images
        .map(img => img.frameId)
        .filter(id => id && id !== 'none')
    )]

    return {
      title: formData.title || formData.titleAr,
      title_ar: formData.titleAr,
      subtitle: formData.subtitle.trim() || null,
      price: parseFloat(formData.price),
      old_price: formData.oldPrice ? parseFloat(formData.oldPrice) : null,
      discount_percentage: formData.discountPercentage ? parseFloat(formData.discountPercentage) : null,
      description: formData.description || formData.descriptionAr,
      description_ar: formData.descriptionAr,
      description_font_size: parseInt(formData.descriptionFontSize) || 15,
      description_color: formData.descriptionColor || '#4b5563',
      description_align: formData.descriptionAlign || 'right',
      description_bold: formData.descriptionBold || false,
      image: formData.images[0]?.url || formData.image,
      stock: parseInt(formData.stock) || 0,
      category: formData.category,
      category_ar: formData.category,
      artist: formData.artist || formData.artistAr,
      artist_ar: formData.artistAr,
      artist_bio: formData.artistBio || formData.artistBioAr,
      artist_bio_ar: formData.artistBioAr,
      artist_inspiration_ar: formData.artistInspirationAr,
      painting_story: formData.paintingStory,
      painting_story_ar: formData.paintingStoryAr,
      story_tabs: (formData.storyTabs || [])
        .map(t => {
          // نحتفظ بس بتنسيقات الكلمات اللي لسه موجودة في النص
          const used = new Set<string>()
          const scan = (txt?: string) => { for (const m of (txt || '').matchAll(/\[\[([a-z0-9]+)\|/g)) used.add(m[1]) }
          scan(t.content); t.rows?.forEach(r => { scan(r.label); scan(r.value) })
          const spans = Object.fromEntries(Object.entries(t.spans || {}).filter(([k]) => used.has(k)))
          return { ...t, title: t.title.trim(), spans: Object.keys(spans).length ? spans : undefined }
        })
        .filter(t => t.title || t.content.trim() || (t.rows && t.rows.some(r => r.label.trim() || r.value.trim()))),
      size: formData.size || formData.sizeAr,
      size_ar: formData.sizeAr,
      medium: formData.medium || formData.mediumAr,
      medium_ar: formData.mediumAr,
      year: parseInt(formData.year) || new Date().getFullYear(),
      featured: formData.featured,
      is_new: formData.isNew,
      is_offer: formData.isOffer,
      offer_ends_at: formData.offerEndsAt ? new Date(formData.offerEndsAt).toISOString() : null,
      seo_title: formData.seoTitle.trim() || null,
      seo_description: formData.seoDescription.trim() || null,
      seo_keywords: formData.seoKeywords.trim() || null,
      frame_color: formData.frameColor,
      dominant_colors: formData.selectedColorIds,
      available_frame_ids: availableFrameIds,
      available_size_ids: formData.selectedSizeIds, // ✅ جديد — يتحفظ زي ما هو (ممكن تكون فاضية)
    }
  }

  const saveProductImages = async (productId: string, images: ImageEntry[]) => {
    if (images.length === 0) return
    await supabase.from('product_images').delete().eq('product_id', productId)
    const { error } = await supabase.from('product_images').insert(
      images.map((entry, index) => ({
        product_id: productId,
        url: entry.url,
        frame_id: entry.frameId === 'none' ? null : entry.frameId,
        order: index,
        is_primary: index === 0,
      }))
    )
    if (error) toast.error('تم حفظ المنتج لكن فشل حفظ بعض الصور: ' + error.message)
  }

  const handleAddProduct = async () => {
    if (!formData.titleAr || !formData.price || !formData.category || formData.images.length === 0) {
      toast.error('من فضلك املأ الحقول المطلوبة: الاسم، السعر، التصنيف، وأضف صورة واحدة على الأقل')
      return
    }
    const { data, error } = await supabase.from('products').insert([buildSupabasePayload()]).select('id').single()
    if (error || !data) { toast.error('فشل إضافة المنتج: ' + (error?.message || '')); return }
    await saveProductImages(data.id, formData.images)
    toast.success('تم إضافة المنتج بنجاح!')
    setIsAddDialogOpen(false)
    resetForm()
    fetchProducts()

    // ✅ نبعت إشعار Push لكل المستخدمين المشتركين
    // لو المنتج جزء من عرض بنبعت رسالة عرض مخصوصة، غير كده رسالة "لوحة جديدة" العادية
    // (من غير ما نوقف أو نفشل عملية الإضافة لو الإشعار فشل لأي سبب)
    supabase.auth.getSession().then(({ data: sessionData }) => {
      const accessToken = sessionData.session?.access_token
      if (!accessToken) return
      fetch('/api/push/notify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(
          formData.isOffer
            ? {
                title: 'عرض جديد في Opal Gallery 🔥',
                body: formData.discountPercentage
                  ? `${formData.titleAr} — خصم ${formData.discountPercentage}%`
                  : formData.titleAr,
                url: `/shop/${data.id}`,
              }
            : {
                title: 'لوحة جديدة في Opal Gallery 🎨',
                body: formData.titleAr,
                url: `/shop/${data.id}`,
              }
        ),
      }).catch(() => {})
    })
  }

  const handleEditProduct = async () => {
    if (!editingProduct || !formData.titleAr || !formData.price) {
      toast.error('من فضلك املأ الحقول المطلوبة')
      return
    }
    const wasOffer = editingProduct.is_offer || false
    const { error } = await supabase.from('products').update(buildSupabasePayload()).eq('id', editingProduct.id)
    if (error) { toast.error('فشل تحديث المنتج: ' + error.message); return }
    if (formData.images.length > 0) await saveProductImages(editingProduct.id, formData.images)
    toast.success('تم تحديث المنتج بنجاح!')

    // ✅ لو المنتج كان عادي وبقى دلوقتي "عرض"، نبعت إشعار Push بالعرض الجديد
    if (!wasOffer && formData.isOffer) {
      supabase.auth.getSession().then(({ data: sessionData }) => {
        const accessToken = sessionData.session?.access_token
        if (!accessToken) return
        fetch('/api/push/notify', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            title: 'عرض جديد في Opal Gallery 🔥',
            body: formData.discountPercentage
              ? `${formData.titleAr} — خصم ${formData.discountPercentage}%`
              : formData.titleAr,
            url: `/shop/${editingProduct.id}`,
          }),
        }).catch(() => {})
      })
    }

    setIsEditDialogOpen(false)
    setEditingProduct(null)
    resetForm()
    fetchProducts()
  }

  const handleDeleteProduct = async (id: string) => {
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) { toast.error('فشل حذف المنتج: ' + error.message); return }
    toast.success('تم حذف المنتج بنجاح!')
    fetchProducts()
  }

  const openEditDialog = async (product: SupabaseProduct) => {
    setEditingProduct(product)
    const { data: imgs } = await supabase
      .from('product_images').select('url, frame_id').eq('product_id', product.id).order('order', { ascending: true })
    const galleryImages: ImageEntry[] = imgs && imgs.length > 0
      ? imgs.map((i: any) => ({ url: i.url, frameId: i.frame_id || 'none' }))
      : (product.image ? [{ url: product.image, frameId: 'none' }] : [])
    setFormData({
      title: product.title || '', titleAr: product.title_ar || '',
      subtitle: product.subtitle || '',
      price: product.price?.toString() || '', oldPrice: product.old_price?.toString() || '',
      discountPercentage: product.discount_percentage?.toString() || '',
      description: product.description || '', descriptionAr: product.description_ar || '',
      descriptionFontSize: product.description_font_size?.toString() || '15',
      descriptionColor: product.description_color || '#4b5563',
      descriptionAlign: (product.description_align as 'right' | 'center' | 'justify') || 'right',
      descriptionBold: product.description_bold || false,
      image: product.image || '', images: galleryImages, newImageUrl: '', newImageFrameId: 'none',
      stock: product.stock?.toString() || '', category: product.category || '',
      artist: product.artist || '', artistAr: product.artist_ar || '',
      artistBio: product.artist_bio || '', artistBioAr: product.artist_bio_ar || '',
      size: product.size || '', sizeAr: product.size_ar || '',
      medium: product.medium || '', mediumAr: product.medium_ar || '',
      year: product.year?.toString() || new Date().getFullYear().toString(),
      featured: product.featured || false,
      isNew: product.is_new || false,
      isOffer: product.is_offer || false,
      offerEndsAt: toLocalInput(product.offer_ends_at),
      seoTitle: product.seo_title || '', seoDescription: product.seo_description || '', seoKeywords: product.seo_keywords || '',
      frameColor: product.frame_color || 'none',
      selectedSizeIds: product.available_size_ids || [], // ✅ جديد — بيجيب المحفوظ فعلياً بدل الكل
      selectedColorIds: product.dominant_colors || [],
      artistInspirationAr: product.artist_inspiration_ar || '',
      paintingStory: product.painting_story || '',
      paintingStoryAr: product.painting_story_ar || '',
      storyTabs: Array.isArray(product.story_tabs) ? product.story_tabs : [],
    })
    setIsEditDialogOpen(true)
  }

  const getFrameColor = (frameId: string) => FRAME_COLORS.find(f => f.id === frameId)?.color || 'transparent'
  const getFrameLabel = (frameId: string) => FRAME_COLORS.find(f => f.id === frameId)?.label || 'بدون'

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-serif">إدارة المنتجات</h1>
          <p className="text-muted-foreground">{products.length} منتج في المتجر</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Dialog open={framingManagerOpen} onOpenChange={setFramingManagerOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Settings className="ml-2 h-4 w-4" />
                إدارة الإطارات ({availableFrames.length})
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Frame className="h-5 w-5 text-primary" /> إدارة خيارات الإطار
                </DialogTitle>
                <DialogDescription>
                  أضف أو عدّل أو احذف أنواع الإطارات — التغييرات هتظهر فوراً في صفحة الشوب
                </DialogDescription>
              </DialogHeader>
              <FramingManager
                frames={supabaseFrames}
                onFramesChange={async () => { await fetchFrames() }}
              />
            </DialogContent>
          </Dialog>

          {/* ✅ جديد — زر إدارة الأحجام */}
          <Dialog open={sizesManagerOpen} onOpenChange={setSizesManagerOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Ruler className="ml-2 h-4 w-4" />
                إدارة الأحجام ({availableSizes.length})
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Ruler className="h-5 w-5 text-primary" /> إدارة خيارات الحجم
                </DialogTitle>
                <DialogDescription>
                  أضف أو عدّل أو احذف أحجام اللوحات — التغييرات هتظهر فوراً في صفحة الشوب
                </DialogDescription>
              </DialogHeader>
              <SizesManager
                sizes={availableSizes}
                onSizesChange={async () => { await fetchSizes() }}
              />
            </DialogContent>
          </Dialog>

          {/* ⏳ زر العداد لكل اللوح */}
          <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Timer className="ml-2 h-4 w-4" /> عداد لكل اللوح
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Timer className="h-5 w-5 text-primary" /> عداد تنازلي لكل اللوح
                </DialogTitle>
                <DialogDescription>
                  حدد وقت انتهاء واحد وطبّقه على مجموعة لوح مرة واحدة. تقدر بعد كده تعدّل لوحة معينة من فورم تعديلها.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>ينتهي في</Label>
                  <Input type="datetime-local" dir="ltr" value={bulkEndsAt} onChange={(e) => setBulkEndsAt(e.target.value)} />
                  <div className="flex flex-wrap gap-2">
                    {[24, 48, 72].map(h => (
                      <Button key={h} type="button" variant="outline" size="sm"
                        onClick={() => setBulkEndsAt(toLocalInput(new Date(Date.now() + h * 3600_000).toISOString()))}>
                        بعد {h} ساعة
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>يتطبق على</Label>
                  <select
                    value={bulkScope}
                    onChange={(e) => setBulkScope(e.target.value as 'all' | 'in_stock' | 'offers')}
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                  >
                    <option value="all">كل المنتجات ({products.length})</option>
                    <option value="in_stock">المنتجات المتاحة فقط ({products.filter(p => p.stock > 0).length})</option>
                    <option value="offers">منتجات العروض فقط ({products.filter(p => p.is_offer).length})</option>
                  </select>
                </div>
              </div>
              <DialogFooter className="gap-2 sm:justify-between">
                <Button type="button" variant="ghost" className="text-destructive" disabled={bulkSaving}
                  onClick={() => applyBulkCountdown(true)}>
                  مسح العداد من اللوح المختارة
                </Button>
                <Button type="button" disabled={bulkSaving} onClick={() => applyBulkCountdown(false)}>
                  {bulkSaving ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : null}
                  تطبيق العداد
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm}>
                <Plus className="ml-2 h-4 w-4" /> إضافة منتج جديد
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>إضافة منتج جديد</DialogTitle>
                <DialogDescription>أدخل بيانات المنتج الجديد</DialogDescription>
              </DialogHeader>
              <ProductForm
                formData={formData}
                setFormData={setFormData}
                onSubmit={handleAddProduct}
                submitLabel="إضافة المنتج"
                availableFrames={availableFrames}
                availableSizes={availableSizes}
                suggestions={suggestions}
                otherProducts={products}
              />
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="border-primary/10">
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="ابحث عن منتج..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pr-10" />
          </div>
        </CardContent>
      </Card>

      <Card className="border-primary/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" /> قائمة المنتجات
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center py-8 text-muted-foreground">جاري تحميل المنتجات...</p>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">الصورة</TableHead>
                    <TableHead>المنتج</TableHead>
                    <TableHead>التصنيف</TableHead>
                    <TableHead>البرواز</TableHead>
                    <TableHead>السعر</TableHead>
                    <TableHead>المخزون</TableHead>
                    <TableHead>الحالة</TableHead>
                    <TableHead className="w-24">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.length === 0 ? (
                    <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">لا توجد منتجات</TableCell></TableRow>
                  ) : (
                    filteredProducts.map((product) => {
                      const hasDiscount = !!product.old_price && product.old_price > product.price
                      return (
                        <TableRow key={product.id}>
                          <TableCell>
                            <div style={{ display: 'inline-block', border: product.frame_color && product.frame_color !== 'none' ? `4px solid ${getFrameColor(product.frame_color)}` : '1px solid #eee', borderRadius: 2 }}>
                              <div className="relative w-12 h-12 overflow-hidden">
                                <Image src={product.image} alt={product.title_ar} fill className="object-cover" />
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div>
                              <p className="font-medium">{product.title_ar}</p>
                              {product.subtitle && (
                                <p className="text-xs text-muted-foreground italic">{product.subtitle}</p>
                              )}
                              <p className="text-sm text-muted-foreground">{product.artist_ar}</p>
                            </div>
                          </TableCell>
                          <TableCell>{product.category || product.category_ar}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {product.frame_color && product.frame_color !== 'none' ? (
                                <><div style={{ width: 16, height: 16, borderRadius: 3, background: getFrameColor(product.frame_color), border: '1px solid rgba(0,0,0,0.15)', flexShrink: 0 }} /><span className="text-sm">{getFrameLabel(product.frame_color)}</span></>
                              ) : (
                                <span className="text-sm text-muted-foreground">بدون</span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">
                            <div className="flex flex-col gap-0.5">
                              {hasDiscount && <span className="text-xs text-muted-foreground line-through">{formatPrice(product.old_price!)}</span>}
                              <div className="flex items-center gap-2">
                                <span>{formatPrice(product.price)}</span>
                                {hasDiscount && product.discount_percentage != null && <Badge style={{ background: '#dc2626', color: '#fff' }}>خصم {product.discount_percentage}%</Badge>}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{product.stock}</TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              {product.is_offer && (
                                <Badge style={{ background: '#dc2626', color: '#fff' }} className="w-fit">🔥 عرض</Badge>
                              )}
                              {product.offer_ends_at && new Date(product.offer_ends_at).getTime() > Date.now() && (
                                <Badge variant="outline" className="w-fit border-destructive text-destructive" title={new Date(product.offer_ends_at).toLocaleString('ar-EG')}>⏳ عداد شغال</Badge>
                              )}
                              {product.featured && <Badge className="bg-primary text-primary-foreground w-fit">مميز</Badge>}
                              {product.is_new && (
                                <Badge style={{ background: '#0A1729', color: '#C9A84C', border: '1px solid #C9A84C' }} className="w-fit">جديد</Badge>
                              )}
                              {product.stock <= 0 && <Badge variant="destructive" className="w-fit">نفذ</Badge>}
                              {product.stock > 0 && product.stock <= 2 && <Badge className="bg-orange-500 text-white w-fit">قليل</Badge>}
                              {product.stock > 2 && !product.featured && !product.is_new && <Badge variant="outline" className="w-fit">متوفر</Badge>}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="icon" onClick={() => openEditDialog(product)}><Pencil className="h-4 w-4" /></Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" /></Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>هل أنت متأكد؟</AlertDialogTitle>
                                    <AlertDialogDescription>سيتم حذف &quot;{product.title_ar}&quot; نهائياً ولا يمكن التراجع.</AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDeleteProduct(product.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">حذف</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>تعديل المنتج</DialogTitle>
            <DialogDescription>قم بتعديل بيانات المنتج</DialogDescription>
          </DialogHeader>
          <ProductForm
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleEditProduct}
            submitLabel="حفظ التغييرات"
            availableFrames={availableFrames}
            availableSizes={availableSizes}
            suggestions={suggestions}
                otherProducts={products}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
