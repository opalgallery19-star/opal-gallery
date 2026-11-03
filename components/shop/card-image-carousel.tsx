'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCardImages } from '@/lib/use-card-images'

interface Props {
  productId: string
  mainImage: string
  alt: string
  /** home card بتستخدم next/image، الشوب بتستخدم img عادي */
  useNextImage?: boolean
  sizes?: string
}

/**
 * كاروسيل الصور جوه الكارت: أسهم + نقط + سحب بالإصبع.
 * بيتحط جوه Link، فكل الأزرار بتمنع الانتقال لصفحة المنتج.
 * لو المنتج له صورة واحدة بس بيعرضها عادي من غير أي عناصر تحكم.
 */
export function CardImageCarousel({ productId, mainImage, alt, useNextImage, sizes }: Props) {
  const images = useCardImages(productId, mainImage)
  const [index, setIndex] = useState(0)
  const touch = useRef<{ x: number; moved: boolean } | null>(null)

  const count = images.length
  const current = Math.min(index, Math.max(count - 1, 0))

  const stop = (e: React.SyntheticEvent) => { e.preventDefault(); e.stopPropagation() }
  const go = (e: React.SyntheticEvent, dir: 1 | -1) => {
    stop(e)
    setIndex(i => (i + dir + count) % count)
  }

  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, moved: false }
  }
  const onTouchMove = (e: React.TouchEvent) => {
    if (!touch.current) return
    if (Math.abs(e.touches[0].clientX - touch.current.x) > 10) touch.current.moved = true
  }
  const onTouchEnd = (e: React.TouchEvent) => {
    const t = touch.current
    touch.current = null
    if (!t || !t.moved || count < 2) return
    const dx = e.changedTouches[0].clientX - t.x
    if (Math.abs(dx) < 40) return
    // منع فتح الرابط بعد السحب
    e.preventDefault()
    setIndex(i => (i + (dx < 0 ? 1 : -1) + count) % count)
  }

  const imgStyle = { width: '100%', height: '100%', display: 'block' } as const

  return (
    <div
      style={{ position: 'absolute', inset: 0 }}
      onTouchStart={count > 1 ? onTouchStart : undefined}
      onTouchMove={count > 1 ? onTouchMove : undefined}
      onTouchEnd={count > 1 ? onTouchEnd : undefined}
    >
      {images.map((src, i) => (
        <div
          key={src}
          aria-hidden={i !== current}
          style={{
            position: 'absolute', inset: 0,
            opacity: i === current ? 1 : 0,
            transition: 'opacity 0.35s ease',
            pointerEvents: 'none',
          }}
        >
          {useNextImage ? (
            <Image
              src={src}
              alt={alt}
              fill
              loading="lazy"
              sizes={sizes}
              className="cc-img"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={alt}
              loading={i === 0 ? 'eager' : 'lazy'}
              className="cc-img"
              style={imgStyle}
            />
          )}
        </div>
      ))}

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="الصورة السابقة"
            onClick={(e) => go(e, -1)}
            className="absolute left-2 top-1/2 z-[5] flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-card/85 text-card-foreground shadow-md backdrop-blur transition hover:bg-card md:opacity-0 md:group-hover:opacity-100"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="الصورة التالية"
            onClick={(e) => go(e, 1)}
            className="absolute right-2 top-1/2 z-[5] flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-card/85 text-card-foreground shadow-md backdrop-blur transition hover:bg-card md:opacity-0 md:group-hover:opacity-100"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="absolute bottom-2 left-0 right-0 z-[5] flex justify-center gap-1.5" dir="ltr">
            {images.map((src, i) => (
              <button
                key={src}
                type="button"
                aria-label={`صورة ${i + 1}`}
                onClick={(e) => { stop(e); setIndex(i) }}
                className={`h-1.5 rounded-full transition-all ${
                  i === current ? 'w-4 bg-white shadow' : 'w-1.5 bg-white/60 hover:bg-white/90'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
