'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft } from 'lucide-react'

type OfferSlide = {
  id: string
  titleAr: string
  image: string
  price: number
  old_price?: number | null
  discount_percentage?: number | null
}

const AUTO_ROTATE_MS = 5000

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
    <section className="relative overflow-hidden" style={{ background: '#0A1729' }}>
      <div className="relative w-full h-[320px] sm:h-[400px] lg:h-[460px]">
        {offers.map((offer, index) => (
          <Link
            key={offer.id}
            href={`/shop/${offer.id}`}
            className="absolute inset-0 block transition-opacity duration-700"
            style={{
              opacity: index === active ? 1 : 0,
              pointerEvents: index === active ? 'auto' : 'none',
            }}
          >
            <Image
              src={offer.image}
              alt={offer.titleAr}
              fill
              priority={index === 0}
              className="object-cover"
              sizes="100vw"
            />
            <div
              className="absolute inset-0"
              style={{ background: 'linear-gradient(to top, rgba(10,23,41,0.9) 0%, rgba(10,23,41,0.25) 55%, rgba(10,23,41,0.55) 100%)' }}
            />

            <div className="absolute inset-0 flex flex-col justify-end items-center text-center px-5 pb-10 sm:pb-14">
              <span
                className="inline-flex items-center gap-2 mb-3"
                style={{
                  background: '#dc2626', color: '#fff', fontSize: 11, fontWeight: 700,
                  letterSpacing: 1, padding: '5px 14px', borderRadius: 999,
                }}
              >
                🔥 عرض خاص
              </span>

              <h2
                style={{ fontFamily: 'serif', fontWeight: 700, color: '#F5F0E0' }}
                className="text-2xl lg:text-4xl mb-3"
              >
                {offer.titleAr}
              </h2>

              <div className="flex items-center gap-3 mb-6">
                {offer.old_price && (
                  <span style={{ fontSize: 14, color: 'rgba(245,240,224,0.5)', textDecoration: 'line-through' }}>
                    {Number(offer.old_price).toLocaleString('ar-EG')} ج.م
                  </span>
                )}
                <span style={{ fontSize: 20, fontWeight: 800, color: '#C9A84C' }}>
                  {Number(offer.price).toLocaleString('ar-EG')} ج.م
                </span>
                {offer.discount_percentage != null && (
                  <span style={{
                    background: '#fff', color: '#dc2626', fontSize: 12, fontWeight: 800,
                    padding: '3px 10px', borderRadius: 6,
                  }}>
                    خصم {offer.discount_percentage}%
                  </span>
                )}
              </div>

              <span
                className="inline-flex items-center gap-2 text-xs"
                style={{
                  background: 'linear-gradient(135deg, #E0C170, #C9A84C)',
                  color: '#0A1729', fontWeight: 700, letterSpacing: 1,
                  padding: '12px 28px',
                }}
              >
                اطلب الآن <ArrowLeft size={14} />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {offers.length > 1 && (
        <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-2 z-10">
          {offers.map((offer, index) => (
            <button
              key={offer.id}
              aria-label={`عرض ${index + 1}`}
              onClick={(e) => { e.preventDefault(); setActive(index) }}
              style={{
                width: index === active ? 22 : 8, height: 8, borderRadius: 999,
                background: index === active ? '#C9A84C' : 'rgba(245,240,224,0.35)',
                transition: 'all 0.3s',
                border: 'none', cursor: 'pointer', padding: 0,
              }}
            />
          ))}
        </div>
      )}
    </section>
  )
}
