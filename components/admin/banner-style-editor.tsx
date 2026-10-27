'use client'

import { useMemo, useState } from 'react'
import { Check, ChevronsUpDown, Link2, Minus, Plus, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { BANNER_FONTS, BANNER_WEIGHTS } from '@/lib/home-banners'

// ── ألوان جاهزة (بتظهر تحت كل منتقي لون) ─────────────────────────────
const PRESET_COLORS = ['#ffffff', '#F6F4EE', '#E3D6C0', '#d4af37', '#c9a84c', '#142420', '#000000', '#8a1c1c']

export function ColorField({
  label,
  value,
  fallback,
  onChange,
}: {
  label: string
  value: string | undefined
  /** اللون الافتراضي اللي بيظهر لو مفيش لون مختار */
  fallback: string
  onChange: (v: string | undefined) => void
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="color"
          value={value ?? fallback}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label}
          className="h-9 w-12 cursor-pointer rounded-md border border-border bg-transparent p-0.5"
        />
        <code dir="ltr" className="rounded bg-muted px-2 py-1 text-xs">
          {value ?? fallback}
        </code>
        {value ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(undefined)}>
            <RotateCcw className="ml-1 h-3.5 w-3.5" /> الافتراضي
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">(افتراضي)</span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={`ألوان جاهزة — ${label}`}>
        {PRESET_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onChange(c)}
            aria-label={c}
            title={c}
            className={cn(
              'h-6 w-6 rounded-full border border-border transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
              value?.toLowerCase() === c.toLowerCase() && 'ring-2 ring-primary ring-offset-1',
            )}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
    </div>
  )
}

/** خانة رقم بتقبل الكتابة بحرية (من غير ما تتقيّد وانت بتكتب) وبتثبّت القيمة لما تخلص */
function NumberBox({
  value,
  min,
  max,
  onCommit,
  label,
}: {
  value: number
  min: number
  max: number
  onCommit: (n: number) => void
  label: string
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    if (draft !== null) {
      const n = Number(draft)
      if (draft.trim() !== '' && Number.isFinite(n)) onCommit(Math.min(max, Math.max(min, Math.round(n))))
      setDraft(null)
    }
  }
  return (
    <Input
      type="number"
      inputMode="numeric"
      dir="ltr"
      min={min}
      max={max}
      aria-label={label}
      value={draft ?? String(value)}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget.blur(), undefined)}
      className="h-9 w-[4.5rem] px-1 text-center text-sm tabular-nums"
    />
  )
}

export function SizeField({
  label,
  value,
  fallback,
  min = 10,
  max = 120,
  unit = 'px',
  onChange,
}: {
  label: string
  value: number | undefined
  fallback: number
  min?: number
  max?: number
  unit?: string
  onChange: (v: number | undefined) => void
}) {
  const shown = value ?? fallback
  const bump = (d: number) => onChange(Math.min(max, Math.max(min, shown + d)))
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex items-center gap-1.5">
        <Button type="button" variant="outline" size="icon" className="h-9 w-9 shrink-0" onClick={() => bump(-1)} disabled={shown <= min} aria-label={`تقليل ${label}`}>
          <Minus className="h-4 w-4" />
        </Button>
        <NumberBox value={shown} min={min} max={max} label={label} onCommit={(n) => onChange(n)} />
        <span dir="ltr" className="text-xs text-muted-foreground">{unit}</span>
        <Button type="button" variant="outline" size="icon" className="h-9 w-9 shrink-0" onClick={() => bump(1)} disabled={shown >= max} aria-label={`زيادة ${label}`}>
          <Plus className="h-4 w-4" />
        </Button>
        {value !== undefined && (
          <Button type="button" variant="ghost" size="icon" className="h-9 w-9 shrink-0" onClick={() => onChange(undefined)} aria-label="رجوع للقيمة الافتراضية">
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
      <Slider dir="ltr" min={min} max={max} step={1} value={[shown]} onValueChange={([n]) => onChange(n)} aria-label={label} className="touch-none" />
    </div>
  )
}

export function FontField({ value, onChange }: { value: string | undefined; onChange: (v: string | undefined) => void }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">نوع الخط</p>
      <Select value={value ?? 'tajawal'} onValueChange={(v) => onChange(v === 'tajawal' ? undefined : v)}>
        <SelectTrigger className="w-full" aria-label="نوع الخط">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {BANNER_FONTS.map((f) => (
            <SelectItem key={f.value} value={f.value}>
              <span style={{ fontFamily: `${f.css}, sans-serif` }} className="text-base">
                {f.label}
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export function WeightField({
  value,
  fallback,
  onChange,
}: {
  value: number | undefined
  fallback: number
  onChange: (v: number | undefined) => void
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">سُمك الخط</p>
      <Select value={String(value ?? fallback)} onValueChange={(v) => onChange(Number(v) === fallback ? undefined : Number(v))}>
        <SelectTrigger className="w-full" aria-label="سُمك الخط">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {BANNER_WEIGHTS.map((w) => (
            <SelectItem key={w.value} value={String(w.value)}>
              <span style={{ fontWeight: w.value }}>{w.label}</span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

// ── اختيار وجهة الزر من قايمة (صفحات / أقسام / لوحاتك) ────────────────
export type LinkProduct = { id: string; title_ar: string | null; category: string | null; category_ar: string | null; image: string | null }

const SITE_PAGES: { label: string; href: string }[] = [
  { label: 'الصفحة الرئيسية', href: '/' },
  { label: 'كل اللوحات (المتجر)', href: '/shop' },
  { label: 'اطلب لوحتك الخاصة', href: '/custom-order' },
  { label: 'المجلة الفنية', href: '/blog' },
  { label: 'من نحن', href: '/about' },
  { label: 'تواصل معنا', href: '/contact-us' },
  { label: 'تتبّع الطلب', href: '/track-order' },
  { label: 'المفضلة', href: '/wishlist' },
]

export function LinkPicker({
  value,
  products,
  onChange,
}: {
  value: string
  products: LinkProduct[]
  onChange: (href: string) => void
}) {
  const [open, setOpen] = useState(false)

  const categories = useMemo(() => {
    const seen = new Map<string, string>()
    products.forEach((p) => {
      const id = (p.category ?? '').trim()
      if (id && !seen.has(id)) seen.set(id, (p.category_ar || p.category || id).trim())
    })
    return [...seen.entries()].map(([id, label]) => ({ label: `قسم: ${label}`, href: `/shop?category=${encodeURIComponent(id)}` }))
  }, [products])

  const paintings = useMemo(
    () => products.map((p) => ({ label: p.title_ar || 'لوحة بدون اسم', href: `/shop/${p.id}`, image: p.image })),
    [products],
  )

  const current = useMemo(() => {
    if (!value) return null
    return (
      SITE_PAGES.find((o) => o.href === value) ??
      categories.find((o) => o.href === value) ??
      paintings.find((o) => o.href === value) ??
      null
    )
  }, [value, categories, paintings])

  const pick = (href: string) => {
    onChange(href)
    setOpen(false)
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">الزر يودّي على فين؟</p>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between font-normal">
            <span className="flex min-w-0 items-center gap-2">
              <Link2 className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="truncate">
                {current ? current.label : value ? `رابط مخصص: ${value}` : 'اختار الصفحة أو اللوحة...'}
              </span>
            </span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" aria-hidden />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[var(--radix-popover-trigger-width)] min-w-72 p-0" align="start">
          <Command>
            <CommandInput placeholder="ابحث باسم اللوحة أو الصفحة..." />
            <CommandList className="max-h-72">
              <CommandEmpty>مفيش نتيجة بالاسم ده</CommandEmpty>
              <CommandGroup heading="صفحات الموقع">
                {SITE_PAGES.map((o) => (
                  <CommandItem key={o.href} value={`${o.label} ${o.href}`} onSelect={() => pick(o.href)}>
                    <Check className={cn('ml-2 h-4 w-4', value === o.href ? 'opacity-100' : 'opacity-0')} />
                    {o.label}
                  </CommandItem>
                ))}
              </CommandGroup>
              {categories.length > 0 && (
                <CommandGroup heading="الأقسام">
                  {categories.map((o) => (
                    <CommandItem key={o.href} value={`${o.label} ${o.href}`} onSelect={() => pick(o.href)}>
                      <Check className={cn('ml-2 h-4 w-4', value === o.href ? 'opacity-100' : 'opacity-0')} />
                      {o.label}
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
              {paintings.length > 0 && (
                <CommandGroup heading="لوحاتك">
                  {paintings.map((o) => (
                    <CommandItem key={o.href} value={`${o.label} ${o.href}`} onSelect={() => pick(o.href)}>
                      <Check className={cn('ml-2 h-4 w-4 shrink-0', value === o.href ? 'opacity-100' : 'opacity-0')} />
                      {o.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={o.image} alt="" className="ml-2 h-8 w-8 shrink-0 rounded object-cover" loading="lazy" />
                      ) : null}
                      <span className="truncate">{o.label}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <label className="block space-y-1 text-xs text-muted-foreground">
        <span>أو اكتب رابط مخصص (مسار داخلي يبدأ بـ / أو رابط https://)</span>
        <Input dir="ltr" value={value} onChange={(e) => onChange(e.target.value)} placeholder="/shop" className="text-left text-foreground" />
      </label>
    </div>
  )
}
