'use client'

import { useEffect, useRef, useState } from 'react'
import { BannerSlide } from '@/components/home/hero-banner'
import type { BannerBox, BannerDevice, BannerImageBox, HomeBanner } from '@/lib/home-banners'

/** المقاسات الحقيقية للبانر في الموقع (بالبكسل) — المعاينة بتتعمل بيها وبعدين بتتصغّر لعرض الشاشة */
const FRAME: Record<BannerDevice, { w: number; h: number }> = {
  mobile: { w: 390, h: 352 }, // 22rem زي الموقع
  desktop: { w: 1216, h: 389 }, // max-w-7xl ناقص الحواشي، والارتفاع clamp(20rem, 32vw, 28rem)
}

/**
 * معاينة حيّة بمقاس الكمبيوتر أو الموبايل الحقيقي، بتتصغّر تلقائيًا لو شاشتك أضيق
 * (يعني على التليفون بتشوف شكل الكمبيوتر مصغّر بنفس النسب). النص قابل للسحب جوّاها.
 */
export function BannerDevicePreview({
  banner,
  device,
  onBoxChange,
  editTarget,
  onImageChange,
  replayKey = 0,
}: {
  banner: HomeBanner
  device: BannerDevice
  onBoxChange: (patch: Pick<BannerBox, 'x' | 'y'>) => void
  editTarget: 'text' | 'image'
  onImageChange: (patch: BannerImageBox) => void
  /** بيتغيّر عشان نعيد تشغيل حركة دخول الكلام في المعاينة */
  replayKey?: number
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [hostW, setHostW] = useState(0)

  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setHostW(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const { w, h } = FRAME[device]
  const scale = hostW ? Math.min(1, hostW / w) : 1

  return (
    <div ref={hostRef} className="w-full">
      <div
        className="relative mx-auto overflow-hidden rounded-lg border border-border"
        style={{ width: w * scale, height: h * scale }}
      >
        <div
          className="absolute left-0 top-0 overflow-hidden bg-banner-overlay [container-type:inline-size]"
          style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: 'top left' }}
        >
          <BannerSlide key={replayKey} banner={banner} isActive={false} animate heading="h2" device={device} onBoxChange={onBoxChange} editTarget={editTarget} onImageChange={onImageChange} />
        </div>
      </div>
    </div>
  )
}
