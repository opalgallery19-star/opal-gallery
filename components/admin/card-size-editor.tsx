'use client'

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Loader2, RotateCcw, Save } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { SizeField } from '@/components/admin/banner-style-editor'
import { DeviceSwitch } from '@/components/admin/card-controls'
import type { CardDevice, CardKind, CardSizeBox, CardSizeSettings, ResolvedCardSettings } from '@/lib/card-settings'

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

const KIND_LABELS: Record<CardKind, string> = {
  home: 'كارت الرئيسية',
  shop: 'كارت المتجر',
  category: 'كارت القسم',
}

const DEVICE_NAMES: Record<CardDevice, string> = { desktop: 'الديسكتوب', tablet: 'التابلت', mobile: 'الموبايل' }

type Measured = { cardRight: number; cardMidY: number; frameBottom: number; frameCenterX: number; frameHeight: number }

/**
 * حجم الكروت الموحد: عرض الكارت وارتفاع إطار الصورة لكل جهاز لوحده. اللي بتضبطه هنا بيتطبّق على كل الكروت
 * (الرئيسية والمتجر والأقسام وأي لوحة أو قسم مخصّص) على نفس نوع الجهاز، ومختلف من جهاز للتاني.
 * ممكن تسحب المقبض اللي على جنب الكارت (العرض) واللي تحت الصورة (الارتفاع) بالماوس أو الصباع.
 */
export function CardSizeEditor({
  device,
  onDeviceChange,
  size,
  onChange,
  dirty,
  saving,
  onSave,
  resolvedByKind,
  previewWidths,
  renderCard,
}: {
  device: CardDevice
  onDeviceChange: (d: CardDevice) => void
  size: CardSizeSettings
  onChange: (next: CardSizeSettings) => void
  dirty: boolean
  saving: boolean
  onSave: () => void
  /** الإعدادات النهائية (بالحجم الموحد) لكل نوع كارت على الجهاز المختار */
  resolvedByKind: Record<CardKind, ResolvedCardSettings>
  /** عرض مكان الكارت في المعاينة (px) لكل نوع */
  previewWidths: Record<CardKind, number>
  renderCard: (kind: CardKind, resolved: ResolvedCardSettings) => ReactNode
}) {
  const [kind, setKind] = useState<CardKind>('shop')
  const wrapRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ type: 'w' | 'h'; p: number; v: number } | null>(null)
  const [m, setM] = useState<Measured | null>(null)

  const box: CardSizeBox = size[device] ?? {}
  const resolved = resolvedByKind[kind]
  const hasCustom = Object.values(size).some((b) => b && Object.keys(b).length > 0)

  const setBox = (patch: Partial<CardSizeBox>) => {
    const next: CardSizeBox = { ...box }
    for (const [k, v] of Object.entries(patch) as [keyof CardSizeBox, number | undefined][]) {
      if (v === undefined) delete next[k]
      else next[k] = v
    }
    const out: CardSizeSettings = { ...size }
    if (Object.keys(next).length > 0) out[device] = next
    else delete out[device]
    onChange(out)
  }
  const live = useRef({ box, setBox })
  live.current = { box, setBox }

  // مكان الكارت والإطار جوه المعاينة (عشان المقابض تتحط على حوافهم بالظبط)
  const measure = useCallback(() => {
    const el = wrapRef.current
    if (!el) return
    const w = el.getBoundingClientRect()
    const card = el.querySelector('.cc-card-w')?.getBoundingClientRect()
    const frame = el.querySelector('.cc-frame')?.getBoundingClientRect()
    if (!card || !frame) return setM(null)
    setM({
      cardRight: card.right - w.left,
      cardMidY: card.top - w.top + card.height / 2,
      frameBottom: frame.bottom - w.top,
      frameCenterX: frame.left - w.left + frame.width / 2,
      frameHeight: frame.height,
    })
  }, [])

  useLayoutEffect(() => {
    measure()
    const el = wrapRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [measure, kind, device, resolved.cardWidth, resolved.height, resolved.aspect])

  const onDown = (type: 'w' | 'h') => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = {
      type,
      p: type === 'w' ? e.clientX : e.clientY,
      v: type === 'w' ? (live.current.box.cardWidth ?? 100) : (live.current.box.height ?? Math.round(m?.frameHeight ?? 200)),
    }
  }
  const onMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d) return
    if (d.type === 'w') {
      const avail = wrapRef.current?.getBoundingClientRect().width || previewWidths[kind]
      // الكارت متوسّط، فالسحب على جنب واحد بيغيّر العرض من الناحيتين (×2)
      live.current.setBox({ cardWidth: clamp(Math.round(d.v + (((e.clientX - d.p) * 2) / avail) * 100), 50, 100) })
    } else {
      live.current.setBox({ height: clamp(Math.round(d.v + (e.clientY - d.p)), 80, 600) })
    }
  }
  const onUp = () => {
    drag.current = null
  }
  const onKey = (type: 'w' | 'h') => (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 2
    const b = live.current.box
    if (type === 'w' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault()
      live.current.setBox({ cardWidth: clamp((b.cardWidth ?? 100) + (e.key === 'ArrowRight' ? step : -step), 50, 100) })
    }
    if (type === 'h' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault()
      const cur = b.height ?? Math.round(m?.frameHeight ?? 200)
      live.current.setBox({ height: clamp(cur + (e.key === 'ArrowDown' ? step : -step), 80, 600) })
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_minmax(0,26rem)]" role="tabpanel">
      <section className="space-y-5 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">حجم الكروت (موحد)</h2>
            <p className="mt-1 max-w-xl text-sm text-muted-foreground">
              الحجم اللي تضبطه هنا بيتطبّق على كل الكروت على نفس نوع الجهاز، ومحتاج تضبطه مرة واحدة بس. كل جهاز (ديسكتوب / تابلت /
              موبايل) له حجمه المستقل.
            </p>
          </div>
          <Button type="button" onClick={onSave} disabled={saving || !dirty}>
            {saving ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
            {dirty ? 'حفظ الحجم' : 'محفوظ'}
          </Button>
        </div>

        <div className="space-y-2 rounded-lg border border-border bg-muted/40 p-3">
          <p className="text-sm font-bold text-primary">بتعدّل حجم: {DEVICE_NAMES[device]}</p>
          <DeviceSwitch
            value={device}
            onChange={onDeviceChange}
            custom={{
              desktop: !!size.desktop,
              tablet: !!size.tablet,
              mobile: !!size.mobile,
            }}
          />
        </div>

        <SizeField
          label={`عرض الكارت على ${DEVICE_NAMES[device]}`}
          value={box.cardWidth}
          fallback={100}
          min={50}
          max={100}
          unit="%"
          onChange={(v) => setBox({ cardWidth: v })}
        />
        <p className="-mt-3 text-xs text-muted-foreground">100% = الكارت ياخد المساحة كلها، وأقل من كده بيصغر ويتوسّط.</p>

        <div className="space-y-3">
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>
              <span className="font-medium">ارتفاع موحد لإطار الصورة (px)</span>
              <span className="block text-xs text-muted-foreground">لو مقفول، كل كارت بياخد نسبة إطاره العادية.</span>
            </span>
            <Switch
              checked={box.height !== undefined}
              onCheckedChange={(on) => setBox({ height: on ? Math.round(m?.frameHeight ?? 260) : undefined })}
              aria-label="ارتفاع موحد"
            />
          </label>
          {box.height !== undefined && (
            <SizeField
              label={`ارتفاع الإطار على ${DEVICE_NAMES[device]}`}
              value={box.height}
              fallback={260}
              min={80}
              max={600}
              onChange={(v) => setBox({ height: v })}
            />
          )}
        </div>

        {hasCustom && (
          <Button type="button" variant="outline" size="sm" onClick={() => onChange({})}>
            <RotateCcw className="ml-2 h-3.5 w-3.5" /> رجّع كل الأحجام للوضع العادي (كل الأجهزة)
          </Button>
        )}
      </section>

      <section className="h-fit space-y-3 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-20">
        <h3 className="text-base font-bold">المعاينة — {DEVICE_NAMES[device]}</h3>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="نوع الكارت في المعاينة">
          {(['shop', 'home', 'category'] as const).map((k) => (
            <Button
              key={k}
              type="button"
              size="sm"
              role="radio"
              aria-checked={kind === k}
              variant={kind === k ? 'default' : 'outline'}
              onClick={() => setKind(k)}
            >
              {KIND_LABELS[k]}
            </Button>
          ))}
        </div>

        <div className="overflow-hidden rounded-lg bg-muted/60 px-6 pb-8 pt-6">
          <div ref={wrapRef} className="relative mx-auto max-w-full" style={{ width: previewWidths[kind] }}>
            <div aria-hidden className="pointer-events-none select-none">
              {renderCard(kind, resolved)}
            </div>

            {m && (
              <>
                {/* مقبض ارتفاع إطار الصورة — على الحافة السفلية للصورة */}
                <button
                  type="button"
                  aria-label="اسحب لتغيير ارتفاع إطار الصورة (الأسهم لفوق وتحت للضبط)"
                  title="اسحب لتغيير الارتفاع"
                  onPointerDown={onDown('h')}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={onUp}
                  onKeyDown={onKey('h')}
                  className="absolute z-10 h-3.5 w-14 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize touch-none rounded-full bg-primary shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{ left: m.frameCenterX, top: m.frameBottom }}
                />
                {/* مقبض عرض الكارت — على الحافة اليمين للكارت */}
                <button
                  type="button"
                  aria-label="اسحب لتغيير عرض الكارت (الأسهم يمين وشمال للضبط)"
                  title="اسحب لتغيير عرض الكارت"
                  onPointerDown={onDown('w')}
                  onPointerMove={onMove}
                  onPointerUp={onUp}
                  onPointerCancel={onUp}
                  onKeyDown={onKey('w')}
                  className="absolute z-10 h-14 w-3.5 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none rounded-full bg-primary shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  style={{ left: m.cardRight, top: m.cardMidY }}
                />
              </>
            )}
          </div>
        </div>
        <p className="text-center text-xs text-muted-foreground">
          اسحب المقبض اللي على جنب الكارت لتغيير العرض، واللي تحت الصورة لتغيير الارتفاع. المعاينة بالمقاس الحقيقي للجهاز.
        </p>
      </section>
    </div>
  )
}
