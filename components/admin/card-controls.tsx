'use client'

import { Monitor, RotateCcw, Smartphone, Tablet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import {
  CARD_ASPECTS,
  CARD_FITS,
  applySize,
  baseFieldsOf,
  mergeSettings,
  type CardDevice,
  type CardKind,
  type CardSettings,
  type CardSizeSettings,
  type ResolvedCardSettings,
} from '@/lib/card-settings'
import { ColorField, SizeField } from '@/components/admin/banner-style-editor'
import { ImagePositioner } from '@/components/admin/image-positioner'

export const DEVICE_OPTIONS: { id: CardDevice; label: string; short: string; icon: typeof Monitor; width: number }[] = [
  { id: 'desktop', label: 'ديسكتوب (الأساس)', short: 'ديسكتوب', icon: Monitor, width: 280 },
  { id: 'tablet', label: 'تابلت', short: 'تابلت', icon: Tablet, width: 220 },
  { id: 'mobile', label: 'موبايل', short: 'موبايل', icon: Smartphone, width: 168 },
]

/** اختيار الجهاز اللي بتعدّل عليه — `custom` بيعلّم الجهاز اللي ليه تخصيص لوحده */
export function DeviceSwitch({
  value,
  onChange,
  custom,
}: {
  value: CardDevice
  onChange: (d: CardDevice) => void
  custom?: Partial<Record<CardDevice, boolean>>
}) {
  return (
    <div className="inline-flex rounded-lg border border-border p-0.5" role="radiogroup" aria-label="الجهاز">
      {DEVICE_OPTIONS.map((d) => (
        <Button
          key={d.id}
          type="button"
          size="sm"
          variant={value === d.id ? 'default' : 'ghost'}
          role="radio"
          aria-checked={value === d.id}
          onClick={() => onChange(d.id)}
        >
          <d.icon className="ml-1.5 h-3.5 w-3.5" /> {d.short}
          {custom?.[d.id] && <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-highlight" aria-label="له تخصيص" />}
        </Button>
      ))}
    </div>
  )
}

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
  baseByDevice,
  size,
  device,
  onDeviceChange,
  onChange,
  onReset,
  sampleImage,
}: {
  kind: CardKind
  /** الطبقة اللي بتتعدّل (فيها الأساس + تخصيص التابلت/الموبايل) */
  value: CardSettings
  /** القيمة الفعلية لكل جهاز لو الطبقة دي فاضية (الافتراضي أو إعدادات الكل) */
  baseByDevice: Record<CardDevice, ResolvedCardSettings>
  /** حجم الكروت الموحد (عرض + ارتفاع لكل جهاز) — بيغلب أي قيمة تانية */
  size?: CardSizeSettings
  device: CardDevice
  onDeviceChange: (d: CardDevice) => void
  onChange: (patch: CardSettings) => void
  onReset: () => void
  /** صورة للمعاينة في محرر «اسحب وكبّر» — لو مفيش، المحرر مش بيظهر */
  sampleImage?: string | null
}) {
  const fb = COLOR_FALLBACK[kind]
  const isBase = device === 'desktop'
  // الطبقة اللي بنعدّل عليها دلوقتي: الأساس (ديسكتوب) أو تخصيص التابلت/الموبايل
  const layer: CardSettings = isBase ? baseFieldsOf(value) : (value[device] ?? {})
  // اللي هيتطبّق على الجهاز ده لو الطبقة دي ما اتلمسـتش
  const inherited = isBase ? baseByDevice.desktop : mergeSettings(baseByDevice[device], baseFieldsOf(value))
  const sizeBox = size?.[device]
  const resolved = applySize(mergeSettings(inherited, layer), sizeBox)
  const unifiedHeight = sizeBox?.height !== undefined
  // ارتفاع قديم متخزن جوه الكارت نفسه (قبل ما الحجم يبقى موحد)
  const legacyHeight = !unifiedHeight && resolved.height !== undefined
  const fit = resolved.fit
  const aspect = resolved.aspect
  const showTitleColor = true
  const showPrice = kind !== 'category'
  const deviceMeta = DEVICE_OPTIONS.find((d) => d.id === device)!
  const custom = {
    tablet: !!value.tablet && Object.keys(value.tablet).length > 0,
    mobile: !!value.mobile && Object.keys(value.mobile).length > 0,
  }

  // تعديل حقول الصورة/الإطار/العرض: للأساس مباشرة، أو جوه تخصيص الجهاز
  const emitLayout = (patch: CardSettings) => {
    if (isBase) return onChange(patch)
    const next: Record<string, unknown> = { ...layer }
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined) delete next[k]
      else next[k] = v
    }
    onChange({ [device]: Object.keys(next).length > 0 ? next : undefined } as CardSettings)
  }

  return (
    <div className="space-y-6">
      {/* ── الجهاز اللي بتعدّل عليه ── */}
      <section className="space-y-2 rounded-lg border border-border bg-muted/40 p-3">
        <p className="text-sm font-bold text-primary">بتعدّل دلوقتي على: {deviceMeta.short}</p>
        <DeviceSwitch value={device} onChange={onDeviceChange} custom={custom} />
        <p className="text-xs text-muted-foreground">
          {isBase
            ? 'الديسكتوب هو الأساس: اللي تضبطه هنا بيتطبّق على كل الأجهزة، إلا الجهاز اللي تخصّصه لوحده.'
            : custom[device as 'tablet' | 'mobile']
              ? `${deviceMeta.short} له إعدادات خاصة. اللي ما لمستوش بيمشي زي الديسكتوب.`
              : `${deviceMeta.short} ماشي زي الديسكتوب حاليًا. أي تعديل تعمله هنا بيتطبّق على ${deviceMeta.short} بس.`}
        </p>
        {!isBase && custom[device as 'tablet' | 'mobile'] && (
          <Button type="button" variant="outline" size="sm" onClick={() => onChange({ [device]: undefined } as CardSettings)}>
            <RotateCcw className="ml-2 h-3.5 w-3.5" /> رجّع {deviceMeta.short} زي الديسكتوب
          </Button>
        )}
      </section>

      {/* ── الصورة ── */}
      <section className="space-y-5">
        <h3 className="text-sm font-bold text-primary">الصورة وحجم الكارت</h3>
        <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
          حجم الكارت (العرض والارتفاع) موحد لكل الكروت على نفس الجهاز، وبتعدّله من تبويب «حجم الكروت (موحد)». هنا بتظبط الصورة جوه الكارت بس.
        </p>
        <ImagePositioner src={sampleImage} settings={resolved} onChange={emitLayout} previewWidth={deviceMeta.width} />
        <p className="text-xs font-medium text-muted-foreground">ضبط دقيق بالأرقام</p>
        <SizeField label="تكبير / تصغير الصورة" value={layer.zoom} fallback={inherited.zoom} min={100} max={300} unit="%" onChange={(v) => emitLayout({ zoom: v })} />
        <SizeField label="تحريك يمين (+) / شمال (−)" value={layer.x} fallback={inherited.x} min={-50} max={50} unit="%" onChange={(v) => emitLayout({ x: v })} />
        <SizeField label="تحريك تحت (+) / فوق (−)" value={layer.y} fallback={inherited.y} min={-50} max={50} unit="%" onChange={(v) => emitLayout({ y: v })} />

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
                onClick={() => emitLayout({ fit: f.value })}
                title={f.hint}
              >
                {f.label}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{CARD_FITS.find((f) => f.value === fit)?.hint}</p>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">نسبة إطار الصورة</p>
          {unifiedHeight ? (
            <p className="text-xs text-muted-foreground">
              ارتفاع الإطار موحد ({resolved.height}px) من تبويب «حجم الكروت»، فالنسبة مش بتأثر على {deviceMeta.short}.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="نسبة الإطار">
                {CARD_ASPECTS.map((a) => (
                  <Button
                    key={a.value}
                    type="button"
                    size="sm"
                    role="radio"
                    aria-checked={!legacyHeight && aspect === a.value}
                    variant={!legacyHeight && aspect === a.value ? 'default' : 'outline'}
                    onClick={() => emitLayout({ aspect: a.value, height: undefined })}
                  >
                    {a.label}
                  </Button>
                ))}
              </div>
              {legacyHeight && (
                <p className="text-xs text-muted-foreground">
                  الكارت ده عليه ارتفاع ثابت قديم ({resolved.height}px). اختار نسبة من فوق عشان يرجع للنسبة، أو حدّد ارتفاع موحد من تبويب «حجم الكروت».
                </p>
              )}
            </>
          )}
        </div>

        <label className="flex items-start justify-between gap-3 text-sm">
          <span>
            <span className="font-medium">دمج الخلفية البيضاء مع الكارت</span>
            <span className="block text-xs text-muted-foreground">للصور اللي ليها خلفية بيضا، بتخليها تندمج مع لون الكارت</span>
          </span>
          <Switch checked={resolved.blend} onCheckedChange={(v) => emitLayout({ blend: v })} aria-label="دمج الخلفية البيضاء" />
        </label>

        <ColorField label="لون خلف الصورة (بيبان مع «احتواء»)" value={value.imgBg} fallback="#F5F0E8" onChange={(v) => onChange({ imgBg: v })} />
      </section>

      {/* ── الكارت نفسه ── */}
      <section className="space-y-5 border-t border-border pt-5">
        <h3 className="text-sm font-bold text-primary">شكل الكارت (ألوان وحواف — لكل الأجهزة)</h3>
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
          <Switch checked={value.hoverZoom ?? baseByDevice.desktop.hoverZoom} onCheckedChange={(v) => onChange({ hoverZoom: v })} aria-label="تكبير عند المرور" />
        </label>
      </section>

      <Button type="button" variant="outline" size="sm" onClick={onReset}>
        <RotateCcw className="ml-2 h-4 w-4" /> إعادة ضبط
      </Button>
    </div>
  )
}
