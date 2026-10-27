'use client'

import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import {
  CARD_ASPECTS,
  CARD_FITS,
  type CardKind,
  type CardSettings,
  type ResolvedCardSettings,
} from '@/lib/card-settings'
import { ColorField, SizeField } from '@/components/admin/banner-style-editor'
import { ImagePositioner } from '@/components/admin/image-positioner'

// القيم اللي بتظهر في منتقي اللون لو مفيش لون مختار (نفس ألوان الكروت الحالية)
const COLOR_FALLBACK: Record<CardKind, { cardBg: string; title: string; price: string; radius: number }> = {
  home: { cardBg: '#F7F4ED', title: '#142420', price: '#142420', radius: 12 },
  shop: { cardBg: '#FFFFFF', title: '#0D1F3C', price: '#C9A84C', radius: 0 },
  category: { cardBg: '#F7F4ED', title: '#142420', price: '#142420', radius: 12 },
}

/**
 * أدوات التحكم في الكارت — بتتستخدم لإعدادات الكل ولتخصيص لوحة لوحدها.
 * `value` = اللي اتعدّل فعلاً، و`base` = القيمة الفعلية اللي هتتطبق لو القيمة فاضية
 * (الافتراضي أو إعدادات الكل)، فالشريط بيبان في مكانه الصح حتى قبل ما تلمسه.
 */
export function CardControls({
  kind,
  value,
  base,
  onChange,
  onReset,
  sampleImage,
}: {
  kind: CardKind
  value: CardSettings
  base: ResolvedCardSettings
  onChange: (patch: CardSettings) => void
  onReset: () => void
  /** صورة للمعاينة في محرر «اسحب وكبّر» — لو مفيش، المحرر مش بيظهر */
  sampleImage?: string | null
}) {
  const fb = COLOR_FALLBACK[kind]
  const hasHeight = (value.height ?? base.height) !== undefined
  const fit = value.fit ?? base.fit
  const aspect = value.aspect ?? base.aspect
  // القيمة الفعلية = اللي اتعدّل فعلاً فوق الأساس (الافتراضي أو إعدادات الكل)
  const effective = { ...base } as Record<string, unknown>
  for (const [k, v] of Object.entries(value)) if (v !== undefined) effective[k] = v
  const resolved = effective as unknown as ResolvedCardSettings
  const showTitleColor = true
  const showPrice = kind !== 'category'

  return (
    <div className="space-y-6">
      {/* ── الصورة ── */}
      <section className="space-y-5">
        <h3 className="text-sm font-bold text-primary">الصورة جوه الكارت</h3>
        <ImagePositioner src={sampleImage} settings={resolved} onChange={onChange} />
        <p className="text-xs font-medium text-muted-foreground">ضبط دقيق بالأرقام</p>
        <SizeField label="تكبير / تصغير الصورة" value={value.zoom} fallback={base.zoom} min={100} max={300} unit="%" onChange={(v) => onChange({ zoom: v })} />
        <SizeField label="تحريك يمين (+) / شمال (−)" value={value.x} fallback={base.x} min={-50} max={50} unit="%" onChange={(v) => onChange({ x: v })} />
        <SizeField label="تحريك تحت (+) / فوق (−)" value={value.y} fallback={base.y} min={-50} max={50} unit="%" onChange={(v) => onChange({ y: v })} />

        <div className="space-y-2">
          <p className="text-sm font-medium">طريقة عرض الصورة</p>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="طريقة عرض الصورة">
            {CARD_FITS.map((f) => (
              <Button
                key={f.value}
                type="button"
                size="sm"
                role="radio"
                aria-checked={fit === f.value}
                variant={fit === f.value ? 'default' : 'outline'}
                onClick={() => onChange({ fit: f.value })}
                title={f.hint}
              >
                {f.label}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{CARD_FITS.find((f) => f.value === fit)?.hint}</p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">شكل إطار الصورة</p>
            <label className="flex items-center gap-2 text-xs">
              <Switch
                checked={hasHeight}
                onCheckedChange={(on) => onChange({ height: on ? (base.height ?? 260) : undefined })}
                aria-label="تحديد ارتفاع خاص"
              />
              تحديد ارتفاع خاص (px)
            </label>
          </div>
          {hasHeight ? (
            <SizeField label="ارتفاع الصورة" value={value.height ?? base.height} fallback={base.height ?? 260} min={80} max={600} onChange={(v) => onChange({ height: v ?? 260 })} />
          ) : (
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="نسبة الإطار">
              {CARD_ASPECTS.map((a) => (
                <Button
                  key={a.value}
                  type="button"
                  size="sm"
                  role="radio"
                  aria-checked={aspect === a.value}
                  variant={aspect === a.value ? 'default' : 'outline'}
                  onClick={() => onChange({ aspect: a.value })}
                >
                  {a.label}
                </Button>
              ))}
            </div>
          )}
        </div>

        <label className="flex items-start justify-between gap-3 text-sm">
          <span>
            <span className="font-medium">دمج الخلفية البيضاء مع الكارت</span>
            <span className="block text-xs text-muted-foreground">للصور اللي ليها خلفية بيضا، بتخليها تندمج مع لون الكارت</span>
          </span>
          <Switch checked={value.blend ?? base.blend} onCheckedChange={(v) => onChange({ blend: v })} aria-label="دمج الخلفية البيضاء" />
        </label>

        <ColorField label="لون خلف الصورة (بيبان مع «احتواء»)" value={value.imgBg} fallback="#F5F0E8" onChange={(v) => onChange({ imgBg: v })} />
      </section>

      {/* ── الكارت نفسه ── */}
      <section className="space-y-5 border-t border-border pt-5">
        <h3 className="text-sm font-bold text-primary">شكل الكارت</h3>
        <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
          الألوان اللي بتختارها هنا بتظهر في الوضع الفاتح بس. في الدارك مود الكارت بياخد ألوان الثيم الداكن تلقائيًا
          (خلفية وخط وسعر)، فمفيش لون هيبوّظ الشكل.
        </p>
        <ColorField label="لون خلفية الكارت" value={value.cardBg} fallback={fb.cardBg} onChange={(v) => onChange({ cardBg: v })} />
        {showTitleColor && (
          <ColorField label={kind === 'category' ? 'لون اسم القسم' : 'لون اسم اللوحة'} value={value.titleColor} fallback={fb.title} onChange={(v) => onChange({ titleColor: v })} />
        )}
        {showPrice && <ColorField label="لون السعر" value={value.priceColor} fallback={fb.price} onChange={(v) => onChange({ priceColor: v })} />}
        <SizeField label="تدوير الحواف" value={value.radius} fallback={fb.radius} min={0} max={40} onChange={(v) => onChange({ radius: v })} />
        <label className={cn('flex items-center justify-between gap-3 text-sm')}>
          <span className="font-medium">تكبير الصورة لما الماوس يعدّي عليها</span>
          <Switch checked={value.hoverZoom ?? base.hoverZoom} onCheckedChange={(v) => onChange({ hoverZoom: v })} aria-label="تكبير عند المرور" />
        </label>
      </section>

      <Button type="button" variant="outline" size="sm" onClick={onReset}>
        <RotateCcw className="ml-2 h-4 w-4" /> إعادة ضبط
      </Button>
    </div>
  )
}
