'use client'

import Link from 'next/link'
import Image from 'next/image'
import { Heart } from 'lucide-react'
import { useWishlist } from '@/lib/wishlist'
import { trackProductClick } from '@/lib/analytics'
import { cn } from '@/lib/utils'
import { frameCss, imageCss, type ProductCardOverrides, type ResolvedCardSettings } from '@/lib/card-settings'
import { useCardSettings } from '@/lib/use-card-settings'

export type HomeProduct = {
  id: string
  titleAr: string
  categoryAr?: string | null
  image: string
  price: number
  old_price?: number | null
  discount_percentage?: number | null
  card_settings?: ProductCardOverrides | null // تخصيص الكارت للوحة دي (من /admin/cards)
}

const formatNumber = (n: number) => Number(n).toLocaleString('ar-EG')

// الخصم: من الحقل المخزّن لو موجود، وإلا بيتحسب من السعر القديم والحالي
function getDiscount(p: HomeProduct): number | null {
  if (p.discount_percentage && p.discount_percentage > 0) return Math.round(p.discount_percentage)
  if (p.old_price && p.old_price > p.price) return Math.round(((p.old_price - p.price) / p.old_price) * 100)
  return null
}

export function HomeProductCard({
  product,
  className,
  settings,
}: {
  product: HomeProduct
  className?: string
  /** معاينة الأدمن: إعدادات جاهزة بدل ما تتقرا من الداتابيز */
  settings?: ResolvedCardSettings
}) {
  const cs = useCardSettings('home', product.card_settings?.home, settings)
  const { isWishlisted, toggleWishlist, loading } = useWishlist(product.id, {
    name: product.titleAr,
    image: product.image,
  })
  const discount = getDiscount(product)
  const hasOld = !!product.old_price && product.old_price > product.price

  return (
    <article
      className={cn(
        'group relative overflow-hidden rounded-xl border border-border bg-card shadow-sm transition duration-300',
        'motion-safe:hover:-translate-y-1 hover:shadow-lg',
        className,
      )}
      style={{
        ...(cs.cardBg ? { backgroundColor: cs.cardBg } : {}),
        ...(cs.radius !== undefined ? { borderRadius: cs.radius } : {}),
      }}
    >
      <Link
        href={`/shop/${product.id}`}
        onClick={() => trackProductClick(product.id, product.titleAr)}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      >
        <div className="relative overflow-hidden bg-muted" style={frameCss(cs)}>
          <div
            className={cn(
              'absolute inset-0',
              cs.hoverZoom && 'transition-transform duration-700 motion-reduce:transition-none group-hover:scale-105',
            )}
          >
            <Image
              src={product.image}
              alt={product.titleAr}
              fill
              loading="lazy"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 25vw"
              style={imageCss(cs)}
            />
          </div>
        </div>

        <div className="space-y-1.5 p-4">
          <h3 className="truncate text-base font-bold text-card-foreground" style={cs.titleColor ? { color: cs.titleColor } : undefined}>{product.titleAr}</h3>
          <p className="truncate text-sm text-muted-foreground">{product.categoryAr || '\u00A0'}</p>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-2">
            {discount !== null && (
              <span className="rounded-md bg-badge px-2 py-0.5 text-xs font-bold text-badge-foreground">
                <span dir="ltr">{formatNumber(discount)}%</span>
              </span>
            )}
            {hasOld && (
              <span className="text-xs text-muted-foreground line-through">
                {formatNumber(product.old_price as number)}
              </span>
            )}
            <span className="text-base font-extrabold text-card-foreground" style={cs.priceColor ? { color: cs.priceColor } : undefined}>
              {formatNumber(product.price)} <span className="text-xs font-medium text-muted-foreground">ج.م</span>
            </span>
          </div>
        </div>
      </Link>

      {/* زر المفضلة — خارج الـ Link عشان مايبقاش زر جوه رابط */}
      <button
        type="button"
        onClick={toggleWishlist}
        disabled={loading}
        aria-label={isWishlisted ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
        aria-pressed={isWishlisted}
        className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-card/80 text-card-foreground backdrop-blur transition hover:bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
      >
        <Heart className={cn('h-[18px] w-[18px]', isWishlisted && 'fill-current text-destructive')} />
      </button>
    </article>
  )
}
