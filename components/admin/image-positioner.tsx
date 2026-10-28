'use client'

import { useEffect, useRef, useState } from 'react'
import { Maximize2, Minus, Move, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MIN_CARD_ZOOM, frameCss, imageCss, type CardSettings, type ResolvedCardSettings } from '@/lib/card-settings'

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/**
 * محرر الصورة جوه الكارت: اسحب الصورة بالماوس/الصباع عشان تحركها، وعجلة الماوس أو القرصة
 * (أو الأزرار) للتكبير والتصغير. اللي بتشوفه هنا هو نفس اللي بيتطبّق على الكارت.
 * الجزء الباهت برّه الإطار هو اللي بيتقص من الصورة.
 */
export function ImagePositioner({
  src,
  settings,
  onChange,
  previewWidth = 280,
}: {
  src: string | null | undefined
  settings: ResolvedCardSettings
  onChange: (patch: CardSettings) => void
  /** عرض الكارت الحقيقي (px) على الجهاز المختار — عشان المقاس اللي بتسحبه يطابق المقاس الفعلي */
  previewWidth?: number
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const start = useRef<{ px: number; py: number; x: number; y: number; zoom: number; dist: number } | null>(null)
  const imgRef = useRef<HTMLImageElement>(null)
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null)
  useEffect(() => setNat(null), [src])
  const live = useRef(settings)
  live.current = settings
  const emit = useRef(onChange)
  emit.current = onChange

  const set = (patch: { x?: number; y?: number; zoom?: number }) => {
    const out: CardSettings = {}
    if (patch.x !== undefined) out.x = clamp(Math.round(patch.x), -50, 50)
    if (patch.y !== undefined) out.y = clamp(Math.round(patch.y), -50, 50)
    if (patch.zoom !== undefined) out.zoom = clamp(Math.round(patch.zoom), MIN_CARD_ZOOM, 300)
    emit.current(out)
  }

  // عجلة الماوس لازم تتسجّل non-passive عشان نمنع سكرول الصفحة
  useEffect(() => {
    const el = frameRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      set({ zoom: live.current.zoom * Math.exp(-e.deltaY * 0.0015) })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [src])

  const dist = () => {
    const [a, b] = Array.from(pointers.current.values())
    return Math.hypot(a.x - b.x, a.y - b.y)
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const s = live.current
    start.current = {
      px: e.clientX,
      py: e.clientY,
      x: s.x,
      y: s.y,
      zoom: s.zoom,
      dist: pointers.current.size === 2 ? dist() : 0,
    }
  }

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId) || !start.current) return
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointers.current.size >= 2) {
      if (!start.current.dist) start.current.dist = dist()
      set({ zoom: start.current.zoom * (dist() / start.current.dist) })
      return
    }
    const rect = frameRef.current?.getBoundingClientRect()
    if (!rect || !rect.width || !rect.height) return
    // المدى الحقيقي اللي الصورة تتحرك فيه = (حجم الصورة بعد الملء والتكبير) − حجم الإطار
    const n = nat ?? (imgRef.current?.naturalWidth ? { w: imgRef.current.naturalWidth, h: imgRef.current.naturalHeight } : null)
    const cover = n ? Math.max(rect.width / n.w, rect.height / n.h) : 1
    const cw = n ? n.w * cover : rect.width
    const ch = n ? n.h * cover : rect.height
    const z = start.current.zoom / 100
    const rangeX = Math.max(cw * z - rect.width, rect.width * 0.1)
    const rangeY = Math.max(ch * z - rect.height, rect.height * 0.1)
    set({
      x: start.current.x + ((e.clientX - start.current.px) / rangeX) * 100,
      y: start.current.y + ((e.clientY - start.current.py) / rangeY) * 100,
    })
  }

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId)
    // لو كان فيه صباعين وفضل واحد، نبدأ السحب من مكانه الحالي
    const s = live.current
    const rest = Array.from(pointers.current.values())[0]
    start.current = rest ? { px: rest.x, py: rest.y, x: s.x, y: s.y, zoom: s.zoom, dist: 0 } : null
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    const s = live.current
    const step = e.shiftKey ? 5 : 1
    const map: Record<string, () => void> = {
      ArrowLeft: () => set({ x: s.x - step }),
      ArrowRight: () => set({ x: s.x + step }),
      ArrowUp: () => set({ y: s.y - step }),
      ArrowDown: () => set({ y: s.y + step }),
      '+': () => set({ zoom: s.zoom + 5 }),
      '=': () => set({ zoom: s.zoom + 5 }),
      '-': () => set({ zoom: s.zoom - 5 }),
    }
    const fn = map[e.key]
    if (fn) {
      e.preventDefault()
      fn()
    }
  }

  if (!src) {
    return <p className="rounded-md bg-muted px-3 py-6 text-center text-xs text-muted-foreground">أضف لوحة أو صورة عشان تقدر تعدّل الصورة من جوه الكارت</p>
  }

  const frame = frameCss(settings)
  const img = imageCss(settings)
  const ghost = { ...img, opacity: 0.3 }

  return (
    <div className="space-y-3">
      <div className="mx-auto w-full max-w-[22rem] overflow-hidden rounded-lg bg-muted/60 p-6">
        <div className="mx-auto max-w-full" style={{ width: previewWidth }}>
        <div className="relative mx-auto" style={{ width: `${settings.cardWidth ?? 100}%` }}>
          {/* الصورة كاملة بشكل باهت — بتبيّن الجزء اللي خارج الإطار */}
          <div aria-hidden className="pointer-events-none absolute inset-0" style={frame}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" draggable={false} className="h-full w-full select-none" style={ghost} />
          </div>
          <div
            ref={frameRef}
            role="application"
            tabIndex={0}
            aria-label="محرر الصورة: اسحب لتحريك الصورة، وعجلة الماوس للتكبير. الأسهم للتحريك وعلامتا + و − للتكبير"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onKeyDown={onKeyDown}
            className="relative cursor-grab touch-none select-none overflow-hidden rounded-sm outline outline-2 outline-primary active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-ring"
            style={{ ...frame, backgroundColor: settings.imgBg ?? 'hsl(var(--muted))' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={imgRef}
              src={src}
              alt=""
              draggable={false}
              onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
              className="h-full w-full select-none"
              style={img}
            />
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
              <Move className="h-3 w-3" aria-hidden /> اسحب
            </span>
          </div>

        </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button type="button" variant="outline" size="icon" className="h-8 w-8" onClick={() => set({ zoom: settings.zoom - 10 })} aria-label="تصغير">
          <Minus className="h-4 w-4" />
        </Button>
        <span dir="ltr" className="min-w-14 rounded bg-muted px-2 py-1 text-center text-xs tabular-nums">
          {settings.zoom}%
        </span>
        <Button type="button" variant="outline" size="icon" className="h-8 w-8" onClick={() => set({ zoom: settings.zoom + 10 })} aria-label="تكبير">
          <Plus className="h-4 w-4" />
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => set({ zoom: 100, x: 0, y: 0 })}>
          <Maximize2 className="ml-1.5 h-3.5 w-3.5" /> توسيط وملء
        </Button>
      </div>
      <p className="text-center text-xs text-muted-foreground">اسحب الصورة جوه الإطار لتحريكها · عجلة الماوس أو قرصة بصباعين للتكبير</p>
    </div>
  )
}
