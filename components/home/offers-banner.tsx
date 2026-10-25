'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

type OfferSlide = {
  id: string
  titleAr: string
  image: string
  price: number
  old_price?: number | null
  discount_percentage?: number | null
  offer_ends_at?: string | null
}

const AUTO_ROTATE_MS = 5000

// ── العداد التنازلي ──────────────────────────────────────────────────────
type Remaining = { days: number; hours: number; minutes: number; seconds: number } | null

function getRemaining(endsAt: string): Remaining {
  const diff = new Date(endsAt).getTime() - Date.now()
  if (diff <= 0) return null
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  }
}

function CountdownTimer({ endsAt }: { endsAt: string }) {
  const [remaining, setRemaining] = useState<Remaining>(() => getRemaining(endsAt))

  useEffect(() => {
    setRemaining(getRemaining(endsAt))
    const timer = setInterval(() => {
      setRemaining(getRemaining(endsAt))
    }, 1000)
    return () => clearInterval(timer)
  }, [endsAt])

  if (!remaining) return null

  const units: [string, number][] = [
    ['يوم', remaining.days],
    ['ساعة', remaining.hours],
    ['دقيقة', remaining.minutes],
    ['ثانية', remaining.seconds],
  ]

  return (
    <div className="flex items-center gap-2 mb-4" dir="ltr">
      {units.map(([label, value]) => (
        <div
          key={label}
          className="flex min-w-[46px] flex-col items-center justify-center rounded-lg border border-banner-foreground/25 bg-banner-foreground/10 px-1 py-1.5"
        >
          <span className="text-lg font-extrabold leading-none text-banner-foreground">
            {String(value).padStart(2, '0')}
          </span>
          <span className="mt-0.5 text-[9px] text-banner-foreground/70">{label}</span>
        </div>
      ))}
    </div>
  )
}

export function OffersBanner({ offers }: { offers: OfferSlide[] }) {
  const [active, setActive] = useState(0)

  useEffect(() => {
    if (offers.length <= 1) return
    const timer = setInterval(() => {
      setActive(prev => (prev + 1) % offers.length)
    }, AUTO_ROTATE_MS)
    return () => clearInterval(timer)
  }, [offers.length])

  useEffect(() => {
    // لو اتغيرت قائمة العروض (مثلاً بعد أول تحميل) نرجع للسلايد الأول
    setActive(0)
  }, [offers.length])

  if (offers.length === 0) return null

  return (
    <section aria-label="العروض الخاصة" className="relative overflow-hidden bg-banner text-banner-foreground">
      <div className="relative h-[320px] w-full sm:h-[400px] lg:h-[460px]">
        {offers.map((offer, index) => (
          <Link
            key={offer.id}
            href={`/shop/${offer.id}`}
            aria-hidden={index !== active}
            tabIndex={index === active ? 0 : -1}
            className={cn(
              'absolute inset-0 block transition-opacity duration-700 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
              index === active ? 'opacity-100' : 'pointer-events-none opacity-0',
            )}
          >
            <Image
              src={offer.image}
              alt={offer.titleAr}
              fill
              priority={index === 0}
              className="object-cover"
              sizes="100vw"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-banner/90 via-banner/25 to-banner/55" />

            <div className="absolute inset-0 flex flex-col items-center justify-end px-5 pb-10 text-center sm:pb-14">
              <span className="mb-3 inline-flex items-center gap-2 rounded-full bg-destructive px-3.5 py-1 text-[11px] font-bold tracking-wide text-destructive-foreground">
                🔥 عرض خاص
              </span>

              <h2 className="mb-3 text-2xl font-extrabold text-banner-foreground lg:text-4xl">{offer.titleAr}</h2>

              <div className="mb-6 flex items-center gap-3">
                {offer.old_price && (
                  <span className="text-sm text-banner-foreground/60 line-through">
                    {Number(offer.old_price).toLocaleString('ar-EG')} ج.م
                  </span>
                )}
                <span className="text-xl font-extrabold text-banner-button">
                  {Number(offer.price).toLocaleString('ar-EG')} ج.م
                </span>
                {offer.discount_percentage != null && (
                  <span className="rounded-md bg-badge px-2.5 py-0.5 text-xs font-extrabold text-badge-foreground">
                    خصم {offer.discount_percentage}%
                  </span>
                )}
              </div>

              {offer.offer_ends_at && <CountdownTimer endsAt={offer.offer_ends_at} />}

              <span className="inline-flex items-center gap-2 rounded-md bg-banner-button px-7 py-3 text-xs font-bold tracking-wide text-banner-button-foreground">
                اطلب الآن <ArrowLeft size={14} />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {offers.length > 1 && (
        <div className="absolute inset-x-0 bottom-3 z-10 flex justify-center gap-2">
          {offers.map((offer, index) => (
            <button
              key={offer.id}
              type="button"
              aria-label={`عرض ${index + 1}`}
              aria-current={index === active}
              onClick={(e) => { e.preventDefault(); setActive(index) }}
              className={cn(
                'h-2 rounded-full transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                index === active ? 'w-[22px] bg-banner-button' : 'w-2 bg-banner-foreground/40',
              )}
            />
          ))}
        </div>
      )}
    </section>
  )
}
