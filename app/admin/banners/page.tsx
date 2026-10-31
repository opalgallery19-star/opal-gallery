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
import { Slider } from '@/components/ui/slider'
import { Sparkles, ArrowDown, ArrowUp, ExternalLink, ImageIcon, Loader2, Monitor, Pin, PinOff, Play, Plus, Save, Smartphone, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import {
  ANIM_DEFAULTS,
  BANNER_ANIM_DIRECTIONS,
  BANNER_PRESETS,
  SLIDE_DEFAULTS,
  type BannerAnimation,
  type BannerSlideTiming,
  BANNER_DEFAULTS,
  MOBILE_DEFAULT_SIZE,
  normalizeBannerStyles,
  resolveBox,
  resolveImage,
  safeBannerLink,
  type BannerBox,
  type BannerDevice,
  type BannerImageBox,
  type BannerStyles,
  type BannerTextPosition,
  type HomeBanner,
} from '@/lib/home-banners'
import { BannerDevicePreview } from '@/components/admin/banner-preview'
import {
  ColorField,
  FontField,
  LinkPicker,
  SizeField,
  WeightField,
  type LinkProduct,
} from '@/components/admin/banner-style-editor'

const IMAGES_BUCKET = 'products' // نفس الـ bucket بتاع المنتجات، والصور تحت مجلد banners/
const MAX_IMAGE_SIZE_MB = 10

type Row = HomeBanner & { isNew?: boolean }

type StyleTab = 'layout' | 'image' | 'animation' | 'slide' | 'eyebrow' | 'title' | 'subtitle' | 'button' | 'overlay'
type ElementTab = Exclude<StyleTab, 'layout' | 'image'>

const styleTabs: { id: StyleTab; label: string }[] = [
  { id: 'layout', label: 'مكان النص' },
  { id: 'image', label: 'الصورة' },
  { id: 'animation', label: 'الحركة والتوقيت' },
  { id: 'eyebrow', label: 'السطر الصغير' },
  { id: 'title', label: 'العنوان' },
  { id: 'subtitle', label: 'النص التوضيحي' },
  { id: 'button', label: 'الزر' },
  { id: 'overlay', label: 'الطبقة الغامقة' },
]

// ألوان النص الافتراضية (بتظهر في منتقي اللون لو مفيش لون مختار)
const DEFAULT_TEXT_COLOR = '#F6F4EE'
const DEFAULT_BUTTON_BG = '#E3D6C0'
const DEFAULT_BUTTON_TEXT = '#142420'

// بنشيل أي عنصر ستايله فاضي قبل الحفظ عشان الـ JSON يفضل صغير ونضيف
function pruneStyles(styles: BannerStyles | null | undefined): BannerStyles {
  const clean = normalizeBannerStyles(styles)
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(clean)) if (v && Object.keys(v).length > 0) out[k] = v
  return out as BannerStyles
}

const radiusOptions = [
  { label: 'حاد', value: 0 },
  { label: 'مُدوَّر', value: 14 },
  { label: 'كبسولة', value: 999 },
]

const POSITION_X: Record<BannerTextPosition, number> = { right: 100, center: 50, left: 0 }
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
  products,
  onSaved,
  onDelete,
  onMove,
  onApplyToAll,
}: {
  row: Row
  index: number
  total: number
  products: LinkProduct[]
  onSaved: (saved: Row, previousId: string) => void
  onDelete: (row: Row) => void
  onMove: (dir: -1 | 1) => void
  onApplyToAll: (animation: BannerAnimation, slide: BannerSlideTiming) => Promise<void>
}) {
  const [form, setForm] = useState<Row>(row)
  const [saving, setSaving] = useState(false)

  // لو إعدادات الحركة/التوقيت اتغيّرت من برّه («طبّق على كل البانرات») نزامنها في النموذج
  // عشان ما نحفظش القديم فوق الجديد بالغلط
  const outerTiming = JSON.stringify([row.styles?.animation ?? null, row.styles?.slide ?? null])
  useEffect(() => {
    const [an, sl] = JSON.parse(outerTiming) as [BannerAnimation | null, BannerSlideTiming | null]
    setForm((f) => {
      const styles = { ...(f.styles ?? {}) } as Record<string, unknown>
      if (an) styles.animation = an
      else delete styles.animation
      if (sl) styles.slide = sl
      else delete styles.slide
      return { ...f, styles: styles as BannerStyles }
    })
  }, [outerTiming])
  const set = <K extends keyof Row>(k: K, v: Row[K]) => setForm((f) => ({ ...f, [k]: v }))
  const [tab, setTab] = useState<StyleTab>('layout')
  const [device, setDevice] = useState<BannerDevice>('desktop')
  const [pinned, setPinned] = useState(true)

  // على التليفون نبدأ بمعاينة الموبايل (هو اللي بتشوفه قدامك)
  useEffect(() => {
    if (window.matchMedia('(max-width: 767px)').matches) setDevice('mobile')
  }, [])

  // مكان/عرض/محاذاة صندوق النص للجهاز المختار (undefined = رجوع للافتراضي)
  const patchBox = (dev: BannerDevice, patch: Partial<BannerBox>) =>
    setForm((f) => {
      const layout = { ...((f.styles as BannerStyles | null | undefined)?.layout ?? {}) } as Record<string, BannerBox>
      const cur: Record<string, unknown> = { ...(layout[dev] ?? {}), ...patch }
      for (const k of Object.keys(cur)) if (cur[k] === undefined) delete cur[k]
      if (Object.keys(cur).length) layout[dev] = cur as BannerBox
      else delete layout[dev]
      return { ...f, styles: { ...(f.styles ?? {}), layout } }
    })
  // تكبير/تحريك الصورة نفسها لجهاز معين (undefined = رجوع للافتراضي)
  const patchImg = (dev: BannerDevice, patch: Partial<BannerImageBox>) =>
    setForm((f) => {
      const image = { ...((f.styles as BannerStyles | null | undefined)?.image ?? {}) } as Record<string, BannerImageBox>
      const cur: Record<string, unknown> = { ...(image[dev] ?? {}), ...patch }
      for (const k of Object.keys(cur)) if (cur[k] === undefined) delete cur[k]
      if (Object.keys(cur).length) image[dev] = cur as BannerImageBox
      else delete image[dev]
      return { ...f, styles: { ...(f.styles ?? {}), image } }
    })
  const resetBox = (dev: BannerDevice) => patchBox(dev, { x: undefined, y: undefined, w: undefined, align: undefined })
  const setPreset = (p: BannerTextPosition) => {
    set('text_position', p)
    patchBox(device, { x: POSITION_X[p], align: p })
  }

  // تعديل خاصية واحدة في ستايل عنصر (undefined = رجوع للافتراضي)
  const patchStyle = (el: ElementTab, patch: Record<string, unknown>) =>
    setForm((f) => {
      const cur: Record<string, unknown> = { ...((f.styles as Record<string, any> | null | undefined)?.[el] ?? {}), ...patch }
      for (const k of Object.keys(cur)) if (cur[k] === undefined) delete cur[k]
      return { ...f, styles: { ...(f.styles ?? {}), [el]: cur } }
    })
  const resetStyle = (el: ElementTab) =>
    setForm((f) => {
      const next = { ...(f.styles ?? {}) } as Record<string, unknown>
      delete next[el]
      return { ...f, styles: next as BannerStyles }
    })
  const st = (normalizeBannerStyles(form.styles) as Record<string, any>)
  const ownBox: BannerBox = st.layout?.[device] ?? {}
  const box = resolveBox(st.layout, form.text_position, device)
  const ownImg: BannerImageBox = st.image?.[device] ?? {}
  const img = resolveImage(st.image, device)
  const isMobile = device === 'mobile'
  const anim = { ...ANIM_DEFAULTS, ...(st.animation ?? {}) }
  const slide = { ...SLIDE_DEFAULTS, ...(st.slide ?? {}) }
  const [applyingAll, setApplyingAll] = useState(false)
  // ضغطة واحدة: اتجاه الكلام + سرعته + توقيت الصور كلها مع بعض
  const applyPreset = (p: (typeof BANNER_PRESETS)[number]) => {
    patchStyle('animation', { ...p.animation })
    patchStyle('slide', { ...p.slide })
    replay()
  }
  const applyAll = async () => {
    if (!window.confirm('هتتطبق إعدادات الحركة والتوقيت دي على كل البانرات المحفوظة وتتحفظ فورًا. متأكد؟')) return
    setApplyingAll(true)
    await onApplyToAll(pruneStyles(form.styles).animation ?? {}, pruneStyles(form.styles).slide ?? {})
    setApplyingAll(false)
  }
  const [replayKey, setReplayKey] = useState(0)
  const replay = () => setReplayKey((k) => k + 1)

  // الترتيب بيتحفظ لوحده من أزرار الأسهم، فمش بيتحسب ضمن "تعديلات غير محفوظة"
  const strip = (r: Row) =>
    JSON.stringify([r.is_active, r.image_desktop, r.image_mobile ?? null, r.eyebrow ?? '', r.title, r.subtitle ?? '', r.button_text ?? '', r.button_link ?? '', r.text_position, pruneStyles(r.styles)])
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
      styles: pruneStyles(form.styles),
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

  const imagesBlock = (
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
  )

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
        {/* لو لسه مفيش صورة، الرفع الأول */}
        {!form.image_desktop && imagesBlock}

        {/* معاينة مباشرة ثابتة فوق وانت بتعدّل — نفس مكوّن الموقع بالظبط */}
        <div
          className={cn(
            'z-30 -mx-2 space-y-2 rounded-lg border border-border bg-background/95 p-2 shadow-sm backdrop-blur supports-[backdrop-filter]:bg-background/85',
            pinned && 'sticky top-16',
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1 rounded-lg bg-muted p-1" role="radiogroup" aria-label="شكل المعاينة">
              {([
                { v: 'mobile', label: 'موبايل', Icon: Smartphone },
                { v: 'desktop', label: 'كمبيوتر', Icon: Monitor },
              ] as const).map(({ v, label, Icon }) => (
                <Button
                  key={v}
                  type="button"
                  size="sm"
                  role="radio"
                  aria-checked={device === v}
                  variant={device === v ? 'default' : 'ghost'}
                  className="h-8 gap-1.5 px-3"
                  onClick={() => setDevice(v)}
                >
                  <Icon className="h-4 w-4" aria-hidden /> {label}
                </Button>
              ))}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setPinned((v) => !v)}
              aria-label={pinned ? 'إلغاء تثبيت المعاينة' : 'تثبيت المعاينة فوق'}
              aria-pressed={pinned}
            >
              {pinned ? <Pin className="h-4 w-4" /> : <PinOff className="h-4 w-4" />}
            </Button>
            <Button type="button" size="sm" onClick={save} disabled={saving || !dirty} className="mr-auto h-8">
              {saving ? <Loader2 className="ml-1.5 h-4 w-4 animate-spin" /> : <Save className="ml-1.5 h-4 w-4" />}
              {dirty ? 'حفظ' : 'محفوظ'}
            </Button>
          </div>
          {form.image_desktop ? (
            <BannerDevicePreview
              banner={{ ...form, styles: form.styles }}
              device={device}
              onBoxChange={(patch) => patchBox(device, patch)}
              editTarget={tab === 'image' ? 'image' : 'text'}
              onImageChange={(patch) => patchImg(device, patch)}
              replayKey={replayKey}
            />
          ) : (
            <div className="flex h-32 items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
              ارفع صورة الكمبيوتر الأول عشان تظهر المعاينة
            </div>
          )}
          <p className="text-center text-xs text-muted-foreground">
            {isMobile ? 'شكل الموبايل' : 'شكل الكمبيوتر'} — {tab === 'image' ? 'اسحب الصورة بصباعك لتحريكها' : 'اسحب النص على الصورة بصباعك لتحريكه'}، والتعديلات بتظهر فورًا
          </p>
        </div>

        {/* اختار العنصر اللي عاوز تعدّله */}
        <div className="space-y-4 rounded-lg border border-border p-4">
          <div className="space-y-1.5">
            <p className="text-sm font-medium">اختار العنصر اللي عاوز تعدّله</p>
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="عناصر البانر">
              {styleTabs.map((t) => (
                <Button
                  key={t.id}
                  type="button"
                  size="sm"
                  role="tab"
                  aria-selected={tab === t.id}
                  variant={tab === t.id ? 'default' : 'outline'}
                  onClick={() => setTab(t.id)}
                >
                  {t.label}
                </Button>
              ))}
            </div>
          </div>

          {/* ── تكبير وتحريك الصورة نفسها ── */}
          {tab === 'image' && (
            <div className="space-y-5" role="tabpanel">
              <p className="text-sm text-muted-foreground">
                بتظبط الصورة على <b>{isMobile ? 'الموبايل' : 'الكمبيوتر'}</b> لوحدها (بدّل من فوق)، فتقدر تنسّق نفس الصورة على الشاشتين.
                اسحب الصورة على المعاينة أو استخدم الأزرار. الصورة دايمًا بتملا الإطار من غير فراغ.
              </p>
              <div className="grid gap-5 md:grid-cols-2">
                <SizeField label="تكبير الصورة" value={ownImg.zoom} fallback={img.zoom} min={100} max={300} unit="%" onChange={(v) => patchImg(device, { zoom: v })} />
                <SizeField label="الجزء الظاهر أفقيًا (0 = الشمال، 100 = اليمين)" value={ownImg.x} fallback={img.x} min={0} max={100} unit="%" onChange={(v) => patchImg(device, { x: v })} />
                <SizeField label="الجزء الظاهر رأسيًا (0 = فوق، 100 = تحت)" value={ownImg.y} fallback={img.y} min={0} max={100} unit="%" onChange={(v) => patchImg(device, { y: v })} />
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => patchImg(device, { zoom: undefined, x: undefined, y: undefined })}>
                رجوع لوضع الصورة الافتراضي ({isMobile ? 'الموبايل' : 'الكمبيوتر'})
              </Button>
            </div>
          )}

          {/* ── مكان وعرض صندوق النص ── */}
          {tab === 'layout' && (
            <div className="space-y-5" role="tabpanel">
              <p className="text-sm text-muted-foreground">
                بتظبط مكان النص على <b>{isMobile ? 'الموبايل' : 'الكمبيوتر'}</b> (بدّل من فوق). تقدر كمان تسحب النص مباشرة على المعاينة.
                {isMobile && ' الموبايل بياخد مكان الكمبيوتر لحد ما تظبطه لوحده.'}
              </p>
              <div className="space-y-1.5">
                <p className="text-sm font-medium">أماكن جاهزة</p>
                <div className="flex gap-2" role="radiogroup" aria-label="مكان النص">
                  {positions.map((p) => (
                    <Button
                      key={p.value}
                      type="button"
                      size="sm"
                      role="radio"
                      aria-checked={box.x === POSITION_X[p.value]}
                      variant={box.x === POSITION_X[p.value] ? 'default' : 'outline'}
                      onClick={() => setPreset(p.value)}
                    >
                      {p.label}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                <SizeField label="أفقي (0 = أقصى الشمال، 100 = أقصى اليمين)" value={ownBox.x} fallback={box.x} min={0} max={100} unit="%" onChange={(v) => patchBox(device, { x: v })} />
                <SizeField label="رأسي (0 = فوق، 100 = تحت)" value={ownBox.y} fallback={box.y} min={0} max={100} unit="%" onChange={(v) => patchBox(device, { y: v })} />
                <SizeField label="عرض صندوق النص" value={ownBox.w} fallback={box.w} min={20} max={100} unit="%" onChange={(v) => patchBox(device, { w: v })} />
                <div className="space-y-2">
                  <p className="text-sm font-medium">محاذاة السطور جوه الصندوق</p>
                  <div className="flex gap-2" role="radiogroup" aria-label="محاذاة النص">
                    {positions.map((p) => (
                      <Button
                        key={p.value}
                        type="button"
                        size="sm"
                        role="radio"
                        aria-checked={box.align === p.value}
                        variant={box.align === p.value ? 'default' : 'outline'}
                        onClick={() => patchBox(device, { align: p.value })}
                      >
                        {p.label}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => resetBox(device)}>
                رجوع للمكان الافتراضي ({isMobile ? 'الموبايل' : 'الكمبيوتر'})
              </Button>
            </div>
          )}

          {/* ── العناصر النصية ── */}
          {(tab === 'eyebrow' || tab === 'title' || tab === 'subtitle') && (
            <div className="space-y-4" role="tabpanel">
              {tab === 'eyebrow' && (
                <label className="block space-y-1.5 text-sm">
                  <span className="font-medium">النص</span>
                  <Input value={form.eyebrow ?? ''} maxLength={60} onChange={(e) => set('eyebrow', e.target.value)} placeholder="مثال: لوحات فنية تحكي قصصًا" />
                </label>
              )}
              {tab === 'title' && (
                <label className="block space-y-1.5 text-sm">
                  <span className="font-medium">النص</span>
                  <Input value={form.title} maxLength={80} onChange={(e) => set('title', e.target.value)} placeholder="مثال: حوّل مساحتك إلى لوحة فنية" />
                </label>
              )}
              {tab === 'subtitle' && (
                <label className="block space-y-1.5 text-sm">
                  <span className="font-medium">النص</span>
                  <Textarea value={form.subtitle ?? ''} maxLength={200} rows={2} onChange={(e) => set('subtitle', e.target.value)} />
                </label>
              )}

              <div className="grid gap-5 md:grid-cols-2">
                <ColorField label="لون الخط" value={st[tab]?.color} fallback={DEFAULT_TEXT_COLOR} onChange={(v) => patchStyle(tab, { color: v })} />
                <FontField value={st[tab]?.font} onChange={(v) => patchStyle(tab, { font: v })} />
                {isMobile ? (
                  <SizeField
                    label="حجم الخط على الموبايل"
                    value={st[tab]?.mobileSize}
                    fallback={st[tab]?.size ? Math.max(12, Math.round(st[tab].size * 0.6)) : MOBILE_DEFAULT_SIZE[tab]}
                    min={8}
                    max={100}
                    onChange={(v) => patchStyle(tab, { mobileSize: v })}
                  />
                ) : (
                  <SizeField
                    label="حجم الخط على الكمبيوتر"
                    value={st[tab]?.size}
                    fallback={BANNER_DEFAULTS[tab].size}
                    onChange={(v) => patchStyle(tab, { size: v })}
                  />
                )}
                <WeightField value={st[tab]?.weight} fallback={BANNER_DEFAULTS[tab].weight} onChange={(v) => patchStyle(tab, { weight: v })} />
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => resetStyle(tab)}>
                رجوع للشكل الافتراضي لـ «{styleTabs.find((t) => t.id === tab)?.label}»
              </Button>
            </div>
          )}

          {/* ── الزر ── */}
          {tab === 'button' && (
            <div className="space-y-5" role="tabpanel">
              <div className="grid gap-4 md:grid-cols-2">
                <label className="block space-y-1.5 text-sm">
                  <span className="font-medium">نص الزر</span>
                  <Input value={form.button_text ?? ''} maxLength={30} onChange={(e) => set('button_text', e.target.value)} placeholder="تسوق الآن" />
                </label>
                <LinkPicker value={form.button_link ?? ''} products={products} onChange={(v) => set('button_link', v)} />
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <ColorField label="لون كتابة الزر" value={st.button?.color} fallback={DEFAULT_BUTTON_TEXT} onChange={(v) => patchStyle('button', { color: v })} />
                <ColorField label="لون خلفية الزر" value={st.button?.bg} fallback={DEFAULT_BUTTON_BG} onChange={(v) => patchStyle('button', { bg: v })} />
                <FontField value={st.button?.font} onChange={(v) => patchStyle('button', { font: v })} />
                {isMobile ? (
                  <SizeField
                    label="حجم الخط على الموبايل"
                    value={st.button?.mobileSize}
                    fallback={st.button?.size ? Math.max(12, Math.round(st.button.size * 0.6)) : MOBILE_DEFAULT_SIZE.button}
                    min={8}
                    max={40}
                    onChange={(v) => patchStyle('button', { mobileSize: v })}
                  />
                ) : (
                  <SizeField label="حجم الخط على الكمبيوتر" value={st.button?.size} fallback={BANNER_DEFAULTS.button.size} min={10} max={40} onChange={(v) => patchStyle('button', { size: v })} />
                )}
                <WeightField value={st.button?.weight} fallback={BANNER_DEFAULTS.button.weight} onChange={(v) => patchStyle('button', { weight: v })} />
                <div className="space-y-2">
                  <p className="text-sm font-medium">شكل حواف الزر</p>
                  <div className="flex gap-2" role="radiogroup" aria-label="شكل حواف الزر">
                    {radiusOptions.map((o) => {
                      const cur = st.button?.radius ?? BANNER_DEFAULTS.button.radius
                      return (
                        <Button
                          key={o.value}
                          type="button"
                          size="sm"
                          role="radio"
                          aria-checked={cur === o.value}
                          variant={cur === o.value ? 'default' : 'outline'}
                          onClick={() => patchStyle('button', { radius: o.value === BANNER_DEFAULTS.button.radius ? undefined : o.value })}
                        >
                          {o.label}
                        </Button>
                      )
                    })}
                  </div>
                </div>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => resetStyle('button')}>
                رجوع للشكل الافتراضي للزر
              </Button>
            </div>
          )}

          {/* ── الحركة والتوقيت ── */}
          {tab === 'animation' && (
            <div className="space-y-6" role="tabpanel">
              <p className="text-sm text-muted-foreground">
                أول ما الصورة تظهر، الكلام (السطر الصغير ← العنوان ← النص ← الزر) بيدخل عليها واحد ورا التاني من الاتجاه اللي تختاره. الحركة بتتعاد مع كل بانر بيظهر، وبتتقفل تلقائيًا لو زائر مفعّل «تقليل الحركة» في جهازه.
              </p>

              {/* إعدادات جاهزة: ضغطة واحدة تظبط كل حاجة */}
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-sm font-medium">
                  <Sparkles className="h-4 w-4 text-highlight" aria-hidden /> إعدادات جاهزة (ضغطة واحدة تظبط الكلام والسرعة وتوقيت الصور)
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {BANNER_PRESETS.map((p) => (
                    <Button
                      key={p.id}
                      type="button"
                      variant="outline"
                      className="h-auto flex-col items-start gap-0.5 whitespace-normal py-2.5 text-right"
                      onClick={() => applyPreset(p)}
                    >
                      <span className="font-bold">{p.label}</span>
                      <span className="text-xs font-normal text-muted-foreground">{p.hint}</span>
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">اتجاه دخول الكلام</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="اتجاه الحركة">
                  {BANNER_ANIM_DIRECTIONS.map((d) => (
                    <Button
                      key={d.value}
                      type="button"
                      size="sm"
                      role="radio"
                      aria-checked={anim.direction === d.value}
                      variant={anim.direction === d.value ? 'default' : 'outline'}
                      onClick={() => {
                        patchStyle('animation', { direction: d.value === 'none' ? undefined : d.value })
                        replay()
                      }}
                    >
                      {d.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="grid gap-5 md:grid-cols-3">
                {([
                  { key: 'duration', label: 'سرعة الحركة (مدتها)', min: 200, max: 2500 },
                  { key: 'delay', label: 'يبدأ الكلام بعد الصورة بـ', min: 0, max: 2500 },
                  { key: 'stagger', label: 'الفاصل بين كل سطر والتاني', min: 0, max: 800 },
                ] as const).map((f) => (
                  <div key={f.key} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{f.label}</span>
                      <span dir="ltr" className="tabular-nums text-muted-foreground">{(anim[f.key] / 1000).toFixed(2)}s</span>
                    </div>
                    <Slider
                      dir="ltr"
                      min={f.min}
                      max={f.max}
                      step={50}
                      value={[anim[f.key]]}
                      onValueChange={([v]) => patchStyle('animation', { [f.key]: v === ANIM_DEFAULTS[f.key] ? undefined : v })}
                      onValueCommit={replay}
                      aria-label={f.label}
                      className="touch-none"
                      disabled={anim.direction === 'none'}
                    />
                  </div>
                ))}
              </div>

              {/* توقيت الصور نفسها */}
              <div className="space-y-4 rounded-lg border border-border p-4">
                <p className="text-sm font-medium">توقيت ظهور الصورة (البانر ده)</p>
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>مدة بقاء الصورة قبل ما تتغيّر</span>
                      <span dir="ltr" className="tabular-nums text-muted-foreground">{(slide.duration / 1000).toFixed(1)}s</span>
                    </div>
                    <Slider
                      dir="ltr"
                      min={2000}
                      max={20000}
                      step={500}
                      value={[slide.duration]}
                      onValueChange={([v]) => patchStyle('slide', { duration: v === SLIDE_DEFAULTS.duration ? undefined : v })}
                      aria-label="مدة بقاء الصورة"
                      className="touch-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span>سرعة ظهورها (الانتقال من اللي قبلها)</span>
                      <span dir="ltr" className="tabular-nums text-muted-foreground">
                        {slide.transition === 0 ? 'فوري' : `${(slide.transition / 1000).toFixed(1)}s`}
                      </span>
                    </div>
                    <Slider
                      dir="ltr"
                      min={0}
                      max={3000}
                      step={100}
                      value={[slide.transition]}
                      onValueChange={([v]) => patchStyle('slide', { transition: v === SLIDE_DEFAULTS.transition ? undefined : v })}
                      aria-label="سرعة الانتقال بين الصورتين"
                      className="touch-none"
                    />
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  التوقيت بيظهر على الموقع نفسه بعد الحفظ (المعاينة بتوريك حركة الكلام بس). لو في بانر واحد بس فمدة البقاء مالهاش تأثير.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={replay} disabled={anim.direction === 'none'}>
                  <Play className="ml-1.5 h-4 w-4" /> شغّل الحركة في المعاينة
                </Button>
                <Button type="button" variant="outline" size="sm" onClick={applyAll} disabled={applyingAll || !!row.isNew}>
                  {applyingAll ? <Loader2 className="ml-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="ml-1.5 h-4 w-4" />}
                  طبّق نفس الحركة والتوقيت على كل البانرات
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    resetStyle('animation')
                    resetStyle('slide')
                    replay()
                  }}
                >
                  رجوع للافتراضي
                </Button>
              </div>
            </div>
          )}

          {/* ── الطبقة الغامقة فوق الصورة ── */}
          {tab === 'overlay' && (
            <div className="space-y-4" role="tabpanel">
              <p className="text-sm text-muted-foreground">
                الطبقة دي بتخلي الكلام مقروء فوق الصورة. لونها ثابت ومش بيتغير بين اللايت والدارك مود. قلّل القوة لو عاوز اللوحة تظهر بألوانها الطبيعية.
              </p>
              <div className="grid gap-5 md:grid-cols-2">
                <ColorField label="لون الطبقة" value={st.overlay?.color} fallback={BANNER_DEFAULTS.overlay.color} onChange={(v) => patchStyle('overlay', { color: v })} />
                <SizeField
                  label="قوة الطبقة"
                  value={st.overlay?.opacity}
                  fallback={BANNER_DEFAULTS.overlay.opacity}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) => patchStyle('overlay', { opacity: v })}
                />
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => resetStyle('overlay')}>
                رجوع للشكل الافتراضي للطبقة
              </Button>
            </div>
          )}
        </div>

        {form.image_desktop && imagesBlock}

        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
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
  const [products, setProducts] = useState<LinkProduct[]>([]) // لقايمة اختيار رابط الزر

  useEffect(() => {
    ;(async () => {
      const { data: prods } = await supabase
        .from('products')
        .select('id,title_ar,category,category_ar,image')
        .order('created_at', { ascending: false })
      if (prods) setProducts(prods as LinkProduct[])
    })()
  }, [])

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
        styles: {},
      },
    ])

  const onSaved = (saved: Row, previousId: string) =>
    setRows((r) => r.map((x) => (x.id === previousId ? saved : x)))

  // يطبّق الحركة + التوقيت على كل البانرات المحفوظة مرة واحدة ويحفظها فورًا
  const applyTimingToAll = async (animation: BannerAnimation, slide: BannerSlideTiming) => {
    const saved = rows.filter((r) => !r.isNew)
    const results = await Promise.all(
      saved.map((r) =>
        supabase
          .from('home_banners')
          .update({
            styles: pruneStyles({ ...(r.styles ?? {}), animation, slide }),
            updated_at: new Date().toISOString(),
          })
          .eq('id', r.id)
          .select()
          .single(),
      ),
    )
    const failed = results.filter((x) => x.error || !x.data)
    const updated = new Map(results.filter((x) => x.data).map((x) => [(x.data as Row).id, x.data as Row]))
    setRows((cur) => cur.map((r) => updated.get(r.id) ?? r))
    if (failed.length) toast.error(`فشل تطبيق الإعدادات على ${failed.length} بانر`)
    else toast.success(`اتطبقت الحركة والتوقيت على ${saved.length} بانر`)
  }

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
                products={products}
                onSaved={onSaved}
                onDelete={onDelete}
                onMove={(dir) => onMove(i, dir)}
                onApplyToAll={applyTimingToAll}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
