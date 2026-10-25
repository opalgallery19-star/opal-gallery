'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Button } from '@/components/ui/button'
import { ArrowDown, ArrowUp, ExternalLink, ImageIcon, Loader2, Plus, Save, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { safeBannerLink, type BannerTextPosition, type HomeBanner } from '@/lib/home-banners'

const IMAGES_BUCKET = 'products' // نفس الـ bucket بتاع المنتجات، والصور تحت مجلد banners/
const MAX_IMAGE_SIZE_MB = 10

type Row = HomeBanner & { isNew?: boolean }

const positions: { value: BannerTextPosition; label: string }[] = [
  { value: 'right', label: 'يمين' },
  { value: 'center', label: 'منتصف' },
  { value: 'left', label: 'يسار' },
]

// تصغير الصورة قبل الرفع (أقصى عرض) + تحويلها JPEG — لو فشل نرفع الأصل
async function resizeToJpeg(file: File, maxWidth: number): Promise<Blob> {
  try {
    const url = URL.createObjectURL(file)
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new window.Image()
      i.onload = () => resolve(i)
      i.onerror = () => reject(new Error('decode'))
      i.src = url
    })
    URL.revokeObjectURL(url)
    const ratio = Math.min(1, maxWidth / img.naturalWidth)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * ratio)
    canvas.height = Math.round(img.naturalHeight * ratio)
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.85))
    return blob ?? file
  } catch {
    return file
  }
}

async function uploadBannerImage(file: File, maxWidth: number): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('الملف ده مش صورة')
  if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) throw new Error(`حجم الصورة أكبر من ${MAX_IMAGE_SIZE_MB} ميجا`)
  const blob = await resizeToJpeg(file, maxWidth)
  const path = `banners/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`
  const { error } = await supabase.storage
    .from(IMAGES_BUCKET)
    .upload(path, blob, { cacheControl: '3600', upsert: false, contentType: 'image/jpeg' })
  if (error) throw new Error(error.message)
  return supabase.storage.from(IMAGES_BUCKET).getPublicUrl(path).data.publicUrl
}

// ── رفع صورة + معاينة ─────────────────────────────────────────────────
function ImageSlot({
  label,
  hint,
  value,
  maxWidth,
  aspect,
  onChange,
  optional,
}: {
  label: string
  hint: string
  value: string | null
  maxWidth: number
  aspect: string
  onChange: (url: string | null) => void
  optional?: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    try {
      onChange(await uploadBannerImage(file, maxWidth))
    } catch (err) {
      toast.error('فشل رفع الصورة: ' + (err instanceof Error ? err.message : 'خطأ غير معروف'))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">
        {label} {optional && <span className="text-xs font-normal text-muted-foreground">(اختياري)</span>}
      </p>
      <div className={cn('relative w-full overflow-hidden rounded-lg border border-dashed border-border bg-muted', aspect)}>
        {value ? (
          <Image src={value} alt="" fill sizes="(max-width: 768px) 100vw, 400px" className="object-cover" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-muted-foreground">
            <ImageIcon className="h-6 w-6" aria-hidden />
            <span className="text-xs">لا توجد صورة</span>
          </div>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{hint}</p>
      <div className="flex gap-2">
        <input ref={inputRef} type="file" accept="image/*" className="sr-only" onChange={pick} aria-label={label} />
        <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => inputRef.current?.click()}>
          <Upload className="ml-2 h-4 w-4" /> {value ? 'تغيير الصورة' : 'رفع صورة'}
        </Button>
        {optional && value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            إزالة
          </Button>
        )}
      </div>
    </div>
  )
}

// ── محرر شريحة واحدة ─────────────────────────────────────────────────
function BannerEditor({
  row,
  index,
  total,
  onSaved,
  onDelete,
  onMove,
}: {
  row: Row
  index: number
  total: number
  onSaved: (saved: Row, previousId: string) => void
  onDelete: (row: Row) => void
  onMove: (dir: -1 | 1) => void
}) {
  const [form, setForm] = useState<Row>(row)
  const [saving, setSaving] = useState(false)
  const set = <K extends keyof Row>(k: K, v: Row[K]) => setForm((f) => ({ ...f, [k]: v }))

  // الترتيب بيتحفظ لوحده من أزرار الأسهم، فمش بيتحسب ضمن "تعديلات غير محفوظة"
  const strip = (r: Row) =>
    JSON.stringify([r.is_active, r.image_desktop, r.image_mobile ?? null, r.eyebrow ?? '', r.title, r.subtitle ?? '', r.button_text ?? '', r.button_link ?? '', r.text_position])
  const dirty = !!row.isNew || strip(form) !== strip(row)

  const save = async () => {
    if (!form.image_desktop) return toast.error('ارفع صورة الكمبيوتر الأول')
    if (form.button_link?.trim() && !safeBannerLink(form.button_link)) {
      return toast.error('رابط الزر لازم يبدأ بـ / (صفحة في الموقع) أو https://')
    }
    if (form.button_text?.trim() && !form.button_link?.trim()) {
      return toast.error('اكتب رابط الزر، أو امسح نص الزر')
    }

    const payload = {
      sort_order: form.sort_order,
      is_active: form.is_active,
      image_desktop: form.image_desktop,
      image_mobile: form.image_mobile || null,
      eyebrow: form.eyebrow?.trim() || null,
      title: form.title.trim(),
      subtitle: form.subtitle?.trim() || null,
      button_text: form.button_text?.trim() || null,
      button_link: form.button_link?.trim() || null,
      text_position: form.text_position,
      updated_at: new Date().toISOString(),
    }

    setSaving(true)
    const query = row.isNew
      ? supabase.from('home_banners').insert(payload).select().single()
      : supabase.from('home_banners').update(payload).eq('id', row.id).select().single()
    const { data, error } = await query
    setSaving(false)

    if (error || !data) return toast.error('فشل الحفظ: ' + (error?.message ?? 'خطأ غير معروف'))
    toast.success('تم حفظ البانر')
    onSaved(data as Row, row.id)
  }

  return (
    <Card className={cn(!form.is_active && 'opacity-80')}>
      <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
        <CardTitle className="text-base">
          البانر {index + 1}
          {row.isNew && <span className="mr-2 text-xs font-normal text-muted-foreground">(جديد — لسه ما اتحفظش)</span>}
        </CardTitle>
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="icon" disabled={index === 0} onClick={() => onMove(-1)} aria-label="تقديم">
            <ArrowUp className="h-4 w-4" />
          </Button>
          <Button type="button" variant="ghost" size="icon" disabled={index === total - 1} onClick={() => onMove(1)} aria-label="تأخير">
            <ArrowDown className="h-4 w-4" />
          </Button>
          <Button type="button" variant="ghost" size="icon" onClick={() => onDelete(row)} aria-label="حذف البانر">
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="grid gap-5 md:grid-cols-[2fr_1fr]">
          <ImageSlot
            label="صورة الكمبيوتر"
            hint="المقاس المقترح 2400×800 بكسل (نسبة 3:1). اترك مساحة فاضية في الجهة اللي هيظهر فيها النص."
            value={form.image_desktop || null}
            maxWidth={2400}
            aspect="aspect-[3/1]"
            onChange={(u) => set('image_desktop', u ?? '')}
          />
          <ImageSlot
            label="صورة الموبايل"
            hint="المقاس المقترح 1200×1100 بكسل. لو سيبتها فاضية هتظهر صورة الكمبيوتر."
            value={form.image_mobile}
            maxWidth={1200}
            aspect="aspect-[12/11]"
            onChange={(u) => set('image_mobile', u)}
            optional
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">سطر صغير فوق العنوان</span>
            <Input value={form.eyebrow ?? ''} maxLength={60} onChange={(e) => set('eyebrow', e.target.value)} placeholder="مثال: لوحات فنية تحكي قصصًا" />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">العنوان</span>
            <Input value={form.title} maxLength={80} onChange={(e) => set('title', e.target.value)} placeholder="مثال: حوّل مساحتك إلى لوحة فنية" />
          </label>
          <label className="space-y-1.5 text-sm md:col-span-2">
            <span className="font-medium">النص التوضيحي</span>
            <Textarea value={form.subtitle ?? ''} maxLength={200} rows={2} onChange={(e) => set('subtitle', e.target.value)} />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">نص الزر</span>
            <Input value={form.button_text ?? ''} maxLength={30} onChange={(e) => set('button_text', e.target.value)} placeholder="تسوق الآن" />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">رابط الزر</span>
            <Input dir="ltr" value={form.button_link ?? ''} onChange={(e) => set('button_link', e.target.value)} placeholder="/shop" className="text-left" />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <div className="space-y-1.5">
            <p className="text-sm font-medium">مكان النص على الصورة</p>
            <div className="flex gap-2" role="radiogroup" aria-label="مكان النص">
              {positions.map((p) => (
                <Button
                  key={p.value}
                  type="button"
                  size="sm"
                  role="radio"
                  aria-checked={form.text_position === p.value}
                  variant={form.text_position === p.value ? 'default' : 'outline'}
                  onClick={() => set('text_position', p.value)}
                >
                  {p.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Switch checked={form.is_active} onCheckedChange={(v) => set('is_active', v)} aria-label="إظهار البانر في الموقع" />
            <span className="text-sm">ظاهر في الموقع</span>
          </div>

          <Button type="button" onClick={save} disabled={saving || !dirty} className="mr-auto">
            {saving ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
            {dirty ? 'حفظ' : 'محفوظ'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

// ── الصفحة ───────────────────────────────────────────────────────────
export default function AdminBannersPage() {
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  useEffect(() => {
    ;(async () => {
      const { data, error } = await supabase
        .from('home_banners')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: true })
      if (error) setLoadError(error.message)
      else setRows((data ?? []) as Row[])
      setLoading(false)
    })()
  }, [])

  const addDraft = () =>
    setRows((r) => [
      ...r,
      {
        id: `new_${Date.now()}`,
        isNew: true,
        sort_order: r.length,
        is_active: true,
        image_desktop: '',
        image_mobile: null,
        eyebrow: '',
        title: '',
        subtitle: '',
        button_text: 'تسوق الآن',
        button_link: '/shop',
        text_position: 'right',
      },
    ])

  const onSaved = (saved: Row, previousId: string) =>
    setRows((r) => r.map((x) => (x.id === previousId ? saved : x)))

  const onDelete = async (row: Row) => {
    if (!row.isNew) {
      if (!window.confirm('متأكد إنك عاوز تحذف البانر ده؟')) return
      const { error } = await supabase.from('home_banners').delete().eq('id', row.id)
      if (error) return toast.error('فشل الحذف: ' + error.message)
      toast.success('تم حذف البانر')
    }
    setRows((r) => r.filter((x) => x.id !== row.id))
  }

  const onMove = async (index: number, dir: -1 | 1) => {
    const j = index + dir
    if (j < 0 || j >= rows.length) return
    const next = [...rows]
    ;[next[index], next[j]] = [next[j], next[index]]
    const renumbered = next.map((x, i) => ({ ...x, sort_order: i }))
    setRows(renumbered)

    const changed = renumbered.filter((x, i) => !x.isNew && rows.find((o) => o.id === x.id)?.sort_order !== i)
    const results = await Promise.all(
      changed.map((x) => supabase.from('home_banners').update({ sort_order: x.sort_order }).eq('id', x.id)),
    )
    if (results.some((r) => r.error)) toast.error('فشل حفظ الترتيب الجديد')
  }

  const activeCount = rows.filter((r) => r.is_active && !r.isNew).length

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <ImageIcon className="h-6 w-6 text-primary" />
            بانر الصفحة الرئيسية
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            الصورة الكبيرة اللي بتظهر في أول الصفحة الرئيسية بعرض الشاشة كلها. تقدر تضيف أكتر من بانر وهيتبدلوا
            تلقائيًا. لو مفيش أي بانر ظاهر، الموقع بيعرض الهيرو القديم (لوحة مميزة في إطار).
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/" target="_blank">
              <ExternalLink className="ml-2 h-4 w-4" /> فتح الموقع
            </Link>
          </Button>
          <Button onClick={addDraft}>
            <Plus className="ml-2 h-4 w-4" /> إضافة بانر
          </Button>
        </div>
      </div>

      {loadError ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">تعذر تحميل البانرات</CardTitle>
            <CardDescription>
              {loadError} — تأكد إنك شغّلت ملف الـ migration:{' '}
              <code dir="ltr">supabase/migrations/20261025_home_banners.sql</code>
            </CardDescription>
          </CardHeader>
        </Card>
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> جاري التحميل...
        </div>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {activeCount > 0 ? `فيه ${activeCount} بانر ظاهر دلوقتي في الموقع.` : 'مفيش بانر ظاهر — الموقع بيعرض الهيرو القديم.'}
          </p>
          <div className="grid gap-4">
            {rows.map((row, i) => (
              <BannerEditor
                key={row.id}
                row={row}
                index={i}
                total={rows.length}
                onSaved={onSaved}
                onDelete={onDelete}
                onMove={(dir) => onMove(i, dir)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
