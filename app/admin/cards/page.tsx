'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { mutate } from 'swr'
import { ImageIcon, LayoutGrid, Loader2, Monitor, Save, Search, Smartphone, Tablet, Trash2, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { uploadAdminImage } from '@/lib/upload-image'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { HomeProductCard } from '@/components/home/home-product-card'
import { CategoriesSection, CategoryCard } from '@/components/home/categories-section'
import { ProductCard } from '@/components/shop/product-card'
import { CardControls, DEVICE_OPTIONS } from '@/components/admin/card-controls'
import { CardSizeEditor } from '@/components/admin/card-size-editor'
import {
  CARD_SIZE_ROW_ID,
  CATEGORY_ROW_PREFIX,
  categoryRowId,
  normalizeCardSettings,
  normalizeOverrides,
  normalizeSizeSettings,
  resolveAllDevices,
  resolveForDevice,
  type CardKind,
  type CardSettings,
  type ProductCardOverrides,
  type CardSizeSettings,
  type ResolvedCardSettings,
} from '@/lib/card-settings'

type Tab = CardKind | 'products' | 'categories' | 'size'
type Device = 'desktop' | 'tablet' | 'mobile'

const tabs: { id: Tab; label: string }[] = [
  { id: 'size', label: 'حجم الكروت (موحد)' },
  { id: 'home', label: 'كروت الرئيسية' },
  { id: 'shop', label: 'كروت المتجر' },
  { id: 'category', label: 'كروت الأقسام (الكل)' },
  { id: 'categories', label: 'كل قسم لوحده' },
  { id: 'products', label: 'كل لوحة لوحدها' },
]

const kindLabel: Record<CardKind, string> = {
  home: 'كروت الصفحة الرئيسية (أحدث اللوحات)',
  shop: 'كروت المتجر (وصفحة المفضلة واللوحات المشابهة)',
  category: 'كروت الأقسام (تسوق حسب القسم)',
}

const devices: { id: Device; label: string; icon: typeof Monitor; width: number }[] = DEVICE_OPTIONS.map((d) => ({
  id: d.id,
  label: d.short,
  icon: d.icon,
  width: d.width,
}))

// عرض كارت القسم في المعاينة (على الموقع w-40 / sm:w-40 / w-36)
const catWidths: Record<Device, number> = { desktop: 160, tablet: 160, mobile: 144 }

// صف المنتج من الداتابيز → الشكل اللي الكروت مستنياه (زي صفحة الرئيسية والمتجر)
function mapProduct(p: any) {
  return {
    ...p,
    titleAr: p.title_ar || '',
    artistAr: p.artist_ar || '',
    descriptionAr: p.description_ar || '',
    categoryAr: p.category_ar || '',
    sizeAr: p.size_ar || '',
    mediumAr: p.medium_ar || '',
    createdAt: p.created_at,
    dominantColors: p.dominant_colors || [],
  }
}

// بنشيل القيم الفاضية (undefined) ونرجّع JSON نضيف للحفظ
const clean = (s: CardSettings): CardSettings => normalizeCardSettings(s)

const applyPatch = (cur: CardSettings, patch: CardSettings): CardSettings => {
  const next: Record<string, unknown> = { ...cur, ...patch }
  for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k]
  return next as CardSettings
}

function DeviceToggle({ value, onChange }: { value: Device; onChange: (d: Device) => void }) {
  return (
    <div className="inline-flex rounded-lg border border-border p-0.5" role="radiogroup" aria-label="حجم المعاينة">
      {devices.map((d) => (
        <Button
          key={d.id}
          type="button"
          size="sm"
          variant={value === d.id ? 'default' : 'ghost'}
          role="radio"
          aria-checked={value === d.id}
          onClick={() => onChange(d.id)}
        >
          <d.icon className="ml-1.5 h-3.5 w-3.5" /> {d.label}
        </Button>
      ))}
    </div>
  )
}

export default function AdminCardsPage() {
  const [tab, setTab] = useState<Tab>('home')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [products, setProducts] = useState<any[]>([])
  const [saved, setSaved] = useState<Record<CardKind, CardSettings>>({ home: {}, shop: {}, category: {} })
  const [draft, setDraft] = useState<Record<CardKind, CardSettings>>({ home: {}, shop: {}, category: {} })
  const [saving, setSaving] = useState(false)
  const [device, setDevice] = useState<Device>('desktop')
  const [sampleId, setSampleId] = useState<string | null>(null)

  // حجم الكروت الموحد (عرض + ارتفاع لكل جهاز) — بيتطبّق على كل الكروت
  const [sizeSaved, setSizeSaved] = useState<CardSizeSettings>({})
  const [sizeDraft, setSizeDraft] = useState<CardSizeSettings>({})

  // تخصيص كل لوحة
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [overrides, setOverrides] = useState<Record<string, ProductCardOverrides>>({})
  const [savedOverrides, setSavedOverrides] = useState<Record<string, ProductCardOverrides>>({})
  const [productKind, setProductKind] = useState<'home' | 'shop'>('shop')

  // تخصيص كل قسم لوحده (صفوف card_settings بـ id = 'category:<القسم>')
  const [catSaved, setCatSaved] = useState<Record<string, CardSettings>>({})
  const [catDraft, setCatDraft] = useState<Record<string, CardSettings>>({})
  const [selectedCat, setSelectedCat] = useState<string | null>(null)
  const [uploadingCat, setUploadingCat] = useState(false)
  const catFileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    ;(async () => {
      const [cs, pr] = await Promise.all([
        supabase.from('card_settings').select('id, settings'),
        supabase.from('products').select('*').order('created_at', { ascending: false }),
      ])
      if (cs.error) {
        setLoadError(cs.error.message)
      } else {
        const next: Record<CardKind, CardSettings> = { home: {}, shop: {}, category: {} }
        const cats: Record<string, CardSettings> = {}
        for (const row of (cs.data ?? []) as { id: string; settings: unknown }[]) {
          if (row.id === CARD_SIZE_ROW_ID) {
            const sz = normalizeSizeSettings(row.settings)
            setSizeSaved(sz)
            setSizeDraft(sz)
          } else if (row.id.startsWith(CATEGORY_ROW_PREFIX)) {
            cats[row.id.slice(CATEGORY_ROW_PREFIX.length)] = normalizeCardSettings(row.settings)
          } else if (row.id in next) {
            next[row.id as CardKind] = normalizeCardSettings(row.settings)
          }
        }
        setSaved(next)
        setDraft(next)
        setCatSaved(cats)
        setCatDraft(cats)
      }
      if (pr.error) {
        setLoadError(pr.error.message)
      } else {
        const rows = pr.data ?? []
        setProducts(rows)
        const ov: Record<string, ProductCardOverrides> = {}
        rows.forEach((p: any) => {
          ov[p.id] = normalizeOverrides(p.card_settings)
        })
        setOverrides(ov)
        setSavedOverrides(ov)
        setSampleId(rows[0]?.id ?? null)
        setSelectedId(rows[0]?.id ?? null)
      }
      setLoading(false)
    })()
  }, [])

  const sample = useMemo(() => products.find((p) => p.id === sampleId) ?? products[0], [products, sampleId])
  const categories = useMemo(() => {
    const seen = new Set<string>()
    const out: { id: string; nameAr: string; image: string | null }[] = []
    products.forEach((p) => {
      const id = (p.category || '').trim()
      if (id && !seen.has(id)) {
        seen.add(id)
        out.push({ id, nameAr: (p.category_ar || p.category || '').trim(), image: p.image || null })
      }
    })
    return out.slice(0, 4)
  }, [products])

  // كل الأقسام (من غير حد أقصى) + صور لوحاتها عشان الأدمن يختار منها صورة القسم
  const allCategories = useMemo(() => {
    const map = new Map<string, { id: string; nameAr: string; image: string | null; images: string[] }>()
    products.forEach((p) => {
      const id = (p.category || '').trim()
      if (!id) return
      let c = map.get(id)
      if (!c) {
        c = { id, nameAr: (p.category_ar || p.category || '').trim(), image: p.image || null, images: [] }
        map.set(id, c)
      }
      if (p.image && !c.images.includes(p.image)) c.images.push(p.image)
    })
    return Array.from(map.values())
  }, [products])

  const selectedCategory = allCategories.find((c) => c.id === selectedCat) ?? allCategories[0]
  const catCur: CardSettings = (selectedCategory && catDraft[selectedCategory.id]) || {}
  const catIsDirty = (id: string) => JSON.stringify(clean(catDraft[id] ?? {})) !== JSON.stringify(catSaved[id] ?? {})

  const patchCategory = (patch: CardSettings) => {
    if (!selectedCategory) return
    const id = selectedCategory.id
    setCatDraft((d) => ({ ...d, [id]: applyPatch(d[id] ?? {}, patch) }))
  }

  const saveCategory = async () => {
    if (!selectedCategory) return
    const id = selectedCategory.id
    setSaving(true)
    const settings = clean(catDraft[id] ?? {})
    const { error } = Object.keys(settings).length
      ? await supabase.from('card_settings').upsert({ id: categoryRowId(id), settings, updated_at: new Date().toISOString() })
      : await supabase.from('card_settings').delete().eq('id', categoryRowId(id))
    setSaving(false)
    if (error) return toast.error('فشل الحفظ: ' + error.message + ' — تأكد إنك شغّلت ملف 20261027_category_cards.sql')
    setCatSaved((s) => ({ ...s, [id]: settings }))
    setCatDraft((s) => ({ ...s, [id]: settings }))
    mutate('card_settings')
    toast.success('تم حفظ القسم')
  }

  const resetCategory = async () => {
    if (!selectedCategory) return
    if (!window.confirm('القسم ده هيرجع لإعدادات كروت الأقسام العامة (وصورته الافتراضية). متأكد؟')) return
    const id = selectedCategory.id
    setSaving(true)
    const { error } = await supabase.from('card_settings').delete().eq('id', categoryRowId(id))
    setSaving(false)
    if (error) return toast.error('فشل: ' + error.message)
    setCatSaved((s) => ({ ...s, [id]: {} }))
    setCatDraft((s) => ({ ...s, [id]: {} }))
    mutate('card_settings')
    toast.success('القسم رجع للإعدادات العامة')
  }

  const pickCategoryFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setUploadingCat(true)
    try {
      patchCategory({ image: await uploadAdminImage(file, 'categories', 900) })
    } catch (err) {
      toast.error('فشل رفع الصورة: ' + (err instanceof Error ? err.message : 'خطأ غير معروف'))
    } finally {
      setUploadingCat(false)
    }
  }

  const customCategoryCount = Object.values(catSaved).filter((o) => Object.keys(o).length > 0).length

  const width = devices.find((d) => d.id === device)!.width

  // ── حجم الكروت الموحد ─────────────────────────────────
  const sizeDirty = JSON.stringify(normalizeSizeSettings(sizeDraft)) !== JSON.stringify(sizeSaved)

  const saveSize = async () => {
    setSaving(true)
    const settings = normalizeSizeSettings(sizeDraft)
    const { error } = await supabase
      .from('card_settings')
      .upsert({ id: CARD_SIZE_ROW_ID, settings, updated_at: new Date().toISOString() })
    setSaving(false)
    if (error) return toast.error('فشل الحفظ: ' + error.message + ' — تأكد إنك شغّلت ملف 20261028_card_size.sql')
    setSizeSaved(settings)
    setSizeDraft(settings)
    mutate('card_settings')
    toast.success('تم حفظ حجم الكروت لكل الأجهزة')
  }

  // ── إعدادات الكل ─────────────────────────────────────
  const saveGlobal = async (kind: CardKind) => {
    setSaving(true)
    const settings = clean(draft[kind])
    const { error } = await supabase
      .from('card_settings')
      .upsert({ id: kind, settings, updated_at: new Date().toISOString() })
    setSaving(false)
    if (error) return toast.error('فشل الحفظ: ' + error.message)
    setSaved((s) => ({ ...s, [kind]: settings }))
    setDraft((s) => ({ ...s, [kind]: settings }))
    mutate('card_settings') // الموقع يجيب الإعدادات الجديدة فورًا
    toast.success('تم حفظ إعدادات الكروت')
  }

  const globalDirty = (kind: CardKind) => JSON.stringify(clean(draft[kind])) !== JSON.stringify(saved[kind])

  // ── تخصيص لوحة ───────────────────────────────────────
  const selected = products.find((p) => p.id === selectedId)
  const curOverride: ProductCardOverrides = (selectedId && overrides[selectedId]) || {}
  const overrideDirty =
    !!selectedId && JSON.stringify(normalizeOverrides(overrides[selectedId])) !== JSON.stringify(savedOverrides[selectedId] ?? {})

  const patchOverride = (kind: 'home' | 'shop', patch: CardSettings) => {
    if (!selectedId) return
    setOverrides((o) => ({
      ...o,
      [selectedId]: { ...(o[selectedId] ?? {}), [kind]: applyPatch(o[selectedId]?.[kind] ?? {}, patch) },
    }))
  }

  const saveOverride = async () => {
    if (!selectedId) return
    setSaving(true)
    const value = normalizeOverrides(overrides[selectedId])
    const { error } = await supabase.from('products').update({ card_settings: value }).eq('id', selectedId)
    setSaving(false)
    if (error) return toast.error('فشل الحفظ: ' + error.message + ' — تأكد إنك شغّلت ملف الـ migration')
    setSavedOverrides((o) => ({ ...o, [selectedId]: value }))
    setOverrides((o) => ({ ...o, [selectedId]: value }))
    toast.success('تم حفظ تخصيص اللوحة')
  }

  const clearOverride = async () => {
    if (!selectedId) return
    if (!window.confirm('هترجّع اللوحة دي لإعدادات الكل. متأكد؟')) return
    setSaving(true)
    const { error } = await supabase.from('products').update({ card_settings: {} }).eq('id', selectedId)
    setSaving(false)
    if (error) return toast.error('فشل: ' + error.message)
    setOverrides((o) => ({ ...o, [selectedId]: {} }))
    setSavedOverrides((o) => ({ ...o, [selectedId]: {} }))
    toast.success('اللوحة رجعت لإعدادات الكل')
  }

  const customizedCount = Object.values(savedOverrides).filter((o) => Object.keys(o).length > 0).length

  const clearAllOverrides = async () => {
    if (customizedCount === 0) return
    if (!window.confirm(`هتمسح التخصيص من ${customizedCount} لوحة وكلهم يرجعوا لإعدادات الكل. متأكد؟`)) return
    setSaving(true)
    const ids = Object.entries(savedOverrides).filter(([, o]) => Object.keys(o).length > 0).map(([id]) => id)
    const { error } = await supabase.from('products').update({ card_settings: {} }).in('id', ids)
    setSaving(false)
    if (error) return toast.error('فشل: ' + error.message)
    setOverrides((o) => Object.fromEntries(Object.keys(o).map((id) => [id, {}])))
    setSavedOverrides((o) => Object.fromEntries(Object.keys(o).map((id) => [id, {}])))
    toast.success('كل اللوحات رجعت لإعدادات الكل')
  }

  const filtered = products.filter((p) => !search.trim() || (p.title_ar ?? '').includes(search.trim()))

  // ── المعاينة ─────────────────────────────────────────
  const renderPreview = (kind: CardKind | 'home' | 'shop', resolved: ResolvedCardSettings, p: any) => {
    if (!p) return <p className="py-10 text-center text-sm text-muted-foreground">أضف لوحة الأول عشان تظهر المعاينة</p>
    const mapped = mapProduct(p)
    if (kind === 'shop') return <ProductCard product={mapped} settings={resolved} />
    return <HomeProductCard product={mapped} settings={resolved} />
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <LayoutGrid className="h-6 w-6 text-primary" />
          تنسيق الكروت
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          اتحكم في شكل صورة الكارت (تكبير، تحريك، ارتفاع، طريقة العرض) وحجم الكارت وألوانه، وكل ده تقدر تظبطه لكل جهاز لوحده
          (ديسكتوب / تابلت / موبايل). اختار نوع الكارت من التبويبات، وبعدين اختار الجهاز من فوق جوه أدوات التحكم.
        </p>
      </div>

      {loadError ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">تعذر تحميل الإعدادات</CardTitle>
            <CardDescription>
              {loadError} — تأكد إنك شغّلت ملف الـ migration: <code dir="ltr">supabase/migrations/20261026_card_settings.sql</code>
            </CardDescription>
          </CardHeader>
        </Card>
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" /> جاري التحميل...
        </div>
      ) : (
        <>
          <div className="inline-flex flex-wrap gap-1 rounded-lg bg-muted p-1" role="tablist" aria-label="أنواع الكروت">
            {tabs.map((t) => (
              <Button
                key={t.id}
                type="button"
                size="sm"
                role="tab"
                aria-selected={tab === t.id}
                variant={tab === t.id ? 'default' : 'ghost'}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </Button>
            ))}
          </div>

          {/* ═════ إعدادات الكل ═════ */}
          {tab !== 'products' && tab !== 'categories' && tab !== 'size' && (
            <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,24rem)]" role="tabpanel">
              <Card>
                <CardHeader className="flex-row items-start justify-between gap-3 space-y-0">
                  <div>
                    <CardTitle className="text-base">{kindLabel[tab]}</CardTitle>
                    <CardDescription>الإعدادات دي بتتطبّق على كل الكروت من النوع ده (إلا اللوحات اللي مخصّصها لوحدها).</CardDescription>
                  </div>
                  <Button type="button" onClick={() => saveGlobal(tab)} disabled={saving || !globalDirty(tab)}>
                    {saving ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
                    {globalDirty(tab) ? 'حفظ الإعدادات' : 'محفوظ'}
                  </Button>
                </CardHeader>
                <CardContent>
                  <CardControls
                    kind={tab}
                    value={draft[tab]}
                    baseByDevice={resolveAllDevices(tab, sizeSaved)}
                    size={sizeSaved}
                    device={device}
                    onDeviceChange={setDevice}
                    sampleImage={tab === 'category' ? categories[0]?.image : sample?.image}
                    onChange={(patch) => setDraft((d) => ({ ...d, [tab]: applyPatch(d[tab], patch) }))}
                    onReset={() => setDraft((d) => ({ ...d, [tab]: {} }))}
                  />
                </CardContent>
              </Card>

              <Card className="h-fit lg:sticky lg:top-20">
                <CardHeader className="space-y-3">
                  <CardTitle className="text-base">المعاينة</CardTitle>
                  <DeviceToggle value={device} onChange={setDevice} />
                  {tab !== 'category' && products.length > 0 && (
                    <label className="block space-y-1 text-xs text-muted-foreground">
                      <span>لوحة المعاينة</span>
                      <select
                        value={sample?.id ?? ''}
                        onChange={(e) => setSampleId(e.target.value)}
                        className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm text-foreground"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title_ar || 'بدون اسم'}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </CardHeader>
                <CardContent>
                  <div aria-hidden className="pointer-events-none mx-auto select-none overflow-hidden" style={{ width: tab === 'category' ? undefined : width }}>
                    {tab === 'category' ? (
                      categories.length > 0 ? (
                        <CategoriesSection categories={categories.slice(0, device === 'mobile' ? 2 : 3)} settings={resolveForDevice('category', device, sizeSaved, draft.category)} />
                      ) : (
                        <p className="py-10 text-center text-sm text-muted-foreground">مفيش أقسام لسه</p>
                      )
                    ) : (
                      renderPreview(tab, resolveForDevice(tab, device, sizeSaved, draft[tab]), sample)
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* ═════ حجم الكروت الموحد ═════ */}
          {tab === 'size' && (
            <CardSizeEditor
              device={device}
              onDeviceChange={setDevice}
              size={sizeDraft}
              onChange={setSizeDraft}
              dirty={sizeDirty}
              saving={saving}
              onSave={saveSize}
              resolvedByKind={{
                home: resolveForDevice('home', device, sizeDraft, saved.home),
                shop: resolveForDevice('shop', device, sizeDraft, saved.shop),
                category: resolveForDevice('category', device, sizeDraft, saved.category),
              }}
              previewWidths={{
                home: devices.find((d) => d.id === device)!.width,
                shop: devices.find((d) => d.id === device)!.width,
                category: catWidths[device],
              }}
              renderCard={(k, r) =>
                k === 'category' ? (
                  categories[0] ? (
                    <CategoryCard category={categories[0]} settings={r} />
                  ) : (
                    <p className="py-10 text-center text-sm text-muted-foreground">مفيش أقسام لسه</p>
                  )
                ) : (
                  renderPreview(k, r, sample)
                )
              }
            />
          )}

          {/* ═════ كل قسم لوحده ═════ */}
          {tab === 'categories' && (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_1fr]" role="tabpanel">
              <Card className="h-fit">
                <CardHeader className="space-y-1">
                  <CardTitle className="text-base">اختار القسم</CardTitle>
                  <CardDescription>
                    {customCategoryCount > 0 ? `${customCategoryCount} قسم مخصّص` : 'كل الأقسام ماشية على الإعدادات العامة'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="max-h-[32rem] space-y-2 overflow-y-auto pr-0.5">
                    {allCategories.map((c) => {
                      const custom = Object.keys(catSaved[c.id] ?? {}).length > 0
                      const thumb = catSaved[c.id]?.image ?? c.image
                      return (
                        <li key={c.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedCat(c.id)}
                            aria-pressed={selectedCategory?.id === c.id}
                            className={cn(
                              'flex w-full items-center gap-3 rounded-lg border p-2 text-right transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                              selectedCategory?.id === c.id ? 'border-primary bg-muted' : 'border-border',
                            )}
                          >
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={thumb} alt="" className="h-12 w-12 shrink-0 rounded object-cover" loading="lazy" />
                            ) : (
                              <span className="h-12 w-12 shrink-0 rounded bg-muted" />
                            )}
                            <span className="min-w-0 flex-1 truncate text-sm font-medium">{c.nameAr || c.id}</span>
                            {custom && <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">مخصّص</span>}
                          </button>
                        </li>
                      )
                    })}
                    {allCategories.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">مفيش أقسام لسه</li>}
                  </ul>
                </CardContent>
              </Card>

              {selectedCategory ? (
                <div className="space-y-6">
                  <Card>
                    <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
                      <div>
                        <CardTitle className="text-base">{selectedCategory.nameAr || selectedCategory.id}</CardTitle>
                        <CardDescription>
                          أي قيمة بتغيّرها هنا بتغلب إعدادات «كروت الأقسام (الكل)» للقسم ده بس. اللي ما لمستوش بيفضل زي الإعدادات العامة.
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={resetCategory}
                          disabled={saving || Object.keys(catSaved[selectedCategory.id] ?? {}).length === 0}
                        >
                          رجوع للإعدادات العامة
                        </Button>
                        <Button type="button" onClick={saveCategory} disabled={saving || !catIsDirty(selectedCategory.id)}>
                          {saving ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
                          {catIsDirty(selectedCategory.id) ? 'حفظ' : 'محفوظ'}
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      {/* ── صورة القسم ── */}
                      <section className="space-y-3">
                        <h3 className="text-sm font-bold text-primary">صورة القسم</h3>
                        <p className="text-xs text-muted-foreground">
                          الافتراضي: صورة أحدث لوحة في القسم. اختار لوحة تانية من القسم، أو ارفع صورة، أو حط رابط.
                        </p>
                        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="اختيار صورة القسم">
                          <button
                            type="button"
                            role="radio"
                            aria-checked={!catCur.image}
                            onClick={() => patchCategory({ image: undefined })}
                            className={cn(
                              'flex h-16 w-16 flex-col items-center justify-center rounded-lg border-2 text-[10px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                              !catCur.image ? 'border-primary bg-muted' : 'border-border hover:bg-muted',
                            )}
                          >
                            <ImageIcon className="mb-0.5 h-4 w-4" aria-hidden />
                            تلقائي
                          </button>
                          {selectedCategory.images.slice(0, 12).map((img) => (
                            <button
                              key={img}
                              type="button"
                              role="radio"
                              aria-checked={catCur.image === img}
                              onClick={() => patchCategory({ image: img })}
                              className={cn(
                                'h-16 w-16 overflow-hidden rounded-lg border-2 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                                catCur.image === img ? 'border-primary' : 'border-border hover:border-primary/50',
                              )}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={img} alt="" className="h-full w-full object-cover" loading="lazy" />
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <input ref={catFileRef} type="file" accept="image/*" className="sr-only" onChange={pickCategoryFile} aria-label="رفع صورة للقسم" />
                          <Button type="button" variant="outline" size="sm" disabled={uploadingCat} onClick={() => catFileRef.current?.click()}>
                            {uploadingCat ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Upload className="ml-2 h-4 w-4" />}
                            رفع صورة
                          </Button>
                          <Input
                            dir="ltr"
                            value={catCur.image ?? ''}
                            onChange={(e) => patchCategory({ image: e.target.value.trim() || undefined })}
                            placeholder="https://… أو /images/…"
                            className="h-9 max-w-sm flex-1"
                            aria-label="رابط صورة القسم"
                          />
                        </div>
                      </section>

                      <div className="border-t border-border pt-5">
                        <CardControls
                          kind="category"
                          value={catCur}
                          baseByDevice={resolveAllDevices('category', sizeSaved, saved.category)}
                          size={sizeSaved}
                          device={device}
                          onDeviceChange={setDevice}
                          sampleImage={catCur.image ?? selectedCategory.image}
                          onChange={patchCategory}
                          onReset={() => setCatDraft((d) => ({ ...d, [selectedCategory.id]: {} }))}
                        />
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="space-y-3">
                      <CardTitle className="text-base">المعاينة</CardTitle>
                      <DeviceToggle value={device} onChange={setDevice} />
                    </CardHeader>
                    <CardContent>
                      <div aria-hidden className="pointer-events-none mx-auto select-none" style={{ width: catWidths[device] }}>
                        <CategoryCard
                          category={selectedCategory}
                          settings={resolveForDevice('category', device, sizeSaved, saved.category, catCur)}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <p className="py-16 text-center text-muted-foreground">مفيش أقسام لسه — أضف لوحات بتصنيفات الأول</p>
              )}
            </div>
          )}

          {/* ═════ كل لوحة لوحدها ═════ */}
          {tab === 'products' && (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,20rem)_1fr]" role="tabpanel">
              <Card className="h-fit">
                <CardHeader className="space-y-3">
                  <CardTitle className="text-base">اختار اللوحة</CardTitle>
                  <div className="relative">
                    <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
                    <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث عن لوحة..." className="pr-9" aria-label="بحث عن لوحة" />
                  </div>
                  {customizedCount > 0 && (
                    <Button type="button" variant="outline" size="sm" onClick={clearAllOverrides} disabled={saving}>
                      <Trash2 className="ml-2 h-4 w-4" /> مسح التخصيص من كل اللوحات ({customizedCount})
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  <ul className="max-h-[32rem] space-y-2 overflow-y-auto pr-0.5">
                    {filtered.map((p) => {
                      const custom = Object.keys(savedOverrides[p.id] ?? {}).length > 0
                      return (
                        <li key={p.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedId(p.id)}
                            aria-pressed={selectedId === p.id}
                            className={cn(
                              'flex w-full items-center gap-3 rounded-lg border p-2 text-right transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                              selectedId === p.id ? 'border-primary bg-muted' : 'border-border',
                            )}
                          >
                            {p.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={p.image} alt="" className="h-12 w-12 shrink-0 rounded object-cover" loading="lazy" />
                            ) : (
                              <span className="h-12 w-12 shrink-0 rounded bg-muted" />
                            )}
                            <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.title_ar || 'بدون اسم'}</span>
                            {custom && <span className="shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary">مخصّصة</span>}
                          </button>
                        </li>
                      )
                    })}
                    {filtered.length === 0 && <li className="py-6 text-center text-sm text-muted-foreground">مفيش نتيجة</li>}
                  </ul>
                </CardContent>
              </Card>

              {selected ? (
                <div className="space-y-6">
                  <Card>
                    <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
                      <div>
                        <CardTitle className="text-base">{selected.title_ar || 'بدون اسم'}</CardTitle>
                        <CardDescription>
                          أي قيمة بتغيّرها هنا بتغلب إعدادات الكل للوحة دي بس. اللي ما لمستوش بيفضل زي إعدادات الكل.
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button type="button" variant="outline" onClick={clearOverride} disabled={saving || Object.keys(savedOverrides[selected.id] ?? {}).length === 0}>
                          رجوع لإعدادات الكل
                        </Button>
                        <Button type="button" onClick={saveOverride} disabled={saving || !overrideDirty}>
                          {saving ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
                          {overrideDirty ? 'حفظ' : 'محفوظ'}
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      <div className="flex gap-2" role="radiogroup" aria-label="نوع الكارت">
                        {(['shop', 'home'] as const).map((k) => (
                          <Button
                            key={k}
                            type="button"
                            size="sm"
                            role="radio"
                            aria-checked={productKind === k}
                            variant={productKind === k ? 'default' : 'outline'}
                            onClick={() => setProductKind(k)}
                          >
                            {k === 'shop' ? 'كارت المتجر' : 'كارت الرئيسية'}
                          </Button>
                        ))}
                      </div>
                      <CardControls
                        kind={productKind}
                        value={curOverride[productKind] ?? {}}
                        baseByDevice={resolveAllDevices(productKind, sizeSaved, saved[productKind])}
                        size={sizeSaved}
                        device={device}
                        onDeviceChange={setDevice}
                        sampleImage={selected.image}
                        onChange={(patch) => patchOverride(productKind, patch)}
                        onReset={() =>
                          setOverrides((o) => {
                            const next = { ...(o[selected.id] ?? {}) }
                            delete next[productKind]
                            return { ...o, [selected.id]: next }
                          })
                        }
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="space-y-3">
                      <CardTitle className="text-base">المعاينة</CardTitle>
                      <DeviceToggle value={device} onChange={setDevice} />
                    </CardHeader>
                    <CardContent>
                      <div aria-hidden className="pointer-events-none grid select-none gap-6 sm:grid-cols-2">
                        {(['home', 'shop'] as const).map((k) => (
                          <div key={k} className="space-y-2">
                            <p className="text-xs text-muted-foreground">{k === 'home' ? 'كارت الرئيسية' : 'كارت المتجر'}</p>
                            <div style={{ width }} className="overflow-hidden">
                              {renderPreview(k, resolveForDevice(k, device, sizeSaved, saved[k], curOverride[k]), selected)}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <p className="py-16 text-center text-muted-foreground">اختار لوحة من القايمة</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
