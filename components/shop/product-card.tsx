'use client'

import Link from 'next/link'
import { useCartStore } from '@/lib/store'
import { useWishlist } from '@/lib/wishlist'
import type { Product } from '@/lib/types'
import { Badge } from '@/components/ui/badge'
import { ShoppingCart, Heart } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { trackProductClick, trackAddToCart } from '@/lib/analytics'
import type { ProductCardOverrides, ResolvedCardSettings } from '@/lib/card-settings'
import { useCardStyle } from '@/lib/use-card-settings'
import { CardImageCarousel } from '@/components/shop/card-image-carousel'
import { OfferCountdown } from '@/components/shop/offer-countdown'

interface ProductCardProps {
  product: Product & {
    frame_color?: string
    old_price?: number | null
    discount_percentage?: number | null
    subtitle?: string | null // ✅ جديد
    card_settings?: ProductCardOverrides | null // تخصيص الكارت للوحة دي (من /admin/cards)
  }
  className?: string
  /** معاينة الأدمن: إعدادات جاهزة بدل ما تتقرا من الداتابيز */
  settings?: ResolvedCardSettings
}

const FRAME_STYLES: Record<string, { border: string; shadow: string }> = {
  gold:   { border: '6px solid #C9A84C', shadow: '0 0 0 1px #a07830, 0 6px 24px rgba(201,168,76,0.3)' },
  black:  { border: '6px solid #1a1a1a', shadow: '0 0 0 1px #333, 0 6px 24px rgba(0,0,0,0.35)' },
  white:  { border: '6px solid #f0ece0', shadow: '0 0 0 1px #d0c8b0, 0 6px 20px rgba(0,0,0,0.12)' },
  silver: { border: '6px solid #b0b8c1', shadow: '0 0 0 1px #8a9099, 0 6px 20px rgba(0,0,0,0.18)' },
  brown:  { border: '6px solid #6b3f1f', shadow: '0 0 0 1px #4a2a0f, 0 6px 20px rgba(0,0,0,0.22)' },
  navy:   { border: '6px solid #0A1729', shadow: '0 0 0 1px #050d1a, 0 6px 20px rgba(0,0,0,0.28)' },
  none:   { border: 'none',              shadow: 'none' },
}

export function ProductCard({ product, className, settings }: ProductCardProps) {
  const { cs, vars } = useCardStyle('shop', product.card_settings?.shop, settings)
  const { addItem } = useCartStore()

  const { isWishlisted, toggleWishlist, loading: wishlistLoading } = useWishlist(product.id, {
    name: product.titleAr,
    image: product.image,
  })

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 }).format(price)

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (product.stock <= 0) {
      toast.error('عذراً، هذا المنتج غير متوفر حالياً')
      return
    }
    addItem(product)
    trackAddToCart(product.id, product.titleAr)
    toast.success('تمت إضافة اللوحة إلى السلة بنجاح')
  }

  const frameKey = product.frame_color && FRAME_STYLES[product.frame_color] ? product.frame_color : 'none'
  const frameStyle = FRAME_STYLES[frameKey]
  const hasDiscount = !!product.old_price && product.old_price > product.price

  return (
    <Link
      href={`/shop/${product.id}`}
      className={cn('group block', className)}
      onClick={() => trackProductClick(product.id, product.titleAr)}
    >
      <div
        style={{
          ...vars,
          ...(cs.radius !== undefined ? { borderRadius: cs.radius } : {}),
        }}
        className="cc-bg cc-card-w overflow-hidden border border-border transition duration-300 group-hover:-translate-y-1 group-hover:shadow-xl"
      >

        {/* ── الصورة ── */}
        <div className="cc-img-bg cc-frame" style={{ position: 'relative', overflow: 'hidden' }}>

          {/* البرواز */}
          <div style={{
            position: 'absolute', inset: 0, zIndex: 2,
            border: frameStyle.border,
            boxShadow: frameStyle.shadow,
            pointerEvents: 'none',
          }} />

          {/* الصورة — كاروسيل لو المنتج له أكتر من صورة بدون إطار */}
          <div
            className={cs.hoverZoom ? 'group-hover:scale-105' : undefined}
            style={{ position: 'absolute', inset: 0, transition: 'transform 0.5s' }}
          >
            <CardImageCarousel
              productId={product.id}
              mainImage={product.image}
              alt={product.titleAr}
            />
          </div>

          {/* زر المفضلة — أعلى اليسار */}
          <button
            onClick={toggleWishlist}
            disabled={wishlistLoading}
            className={cn(
              'absolute left-2.5 top-2.5 z-[5] flex h-9 w-9 items-center justify-center rounded-full border-2 shadow-md backdrop-blur transition',
              isWishlisted
                ? 'border-destructive bg-destructive/90'
                : 'border-highlight/40 bg-card/85 hover:bg-card',
              wishlistLoading ? 'cursor-not-allowed' : 'cursor-pointer',
            )}
            aria-label={isWishlisted ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
          >
            <Heart
              size={16}
              className={cn('transition', isWishlisted ? 'text-white' : 'text-highlight')}
              style={{
                fill: isWishlisted ? '#fff' : 'none',
                transform: wishlistLoading ? 'scale(0.8)' : 'scale(1)',
              }}
            />
          </button>

          {/* overlay — زر السلة */}
          <div style={{
            position: 'absolute', inset: 0, zIndex: 3,
            background: 'linear-gradient(to top, rgba(0,0,0,0.7) 0%, transparent 50%)',
            opacity: 0, transition: 'opacity 0.3s',
            display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
            paddingBottom: 16,
            pointerEvents: 'none',
          }}
            className="group-hover:opacity-100"
          >
            <button
              onClick={handleAddToCart}
              className={cn(
                'pointer-events-auto flex items-center gap-2 px-6 py-2.5 text-[13px] font-bold tracking-wide',
                product.stock <= 0
                  ? 'cursor-not-allowed bg-muted-foreground text-background'
                  : 'cursor-pointer bg-brand text-brand-foreground hover:brightness-95',
              )}
            >
              <ShoppingCart size={15} />
              {product.stock <= 0 ? 'نفذ المخزون' : 'أضف للسلة'}
            </button>
          </div>

          {/* Badges */}
          <div style={{ position: 'absolute', top: 10, right: 10, zIndex: 4, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
            {product.featured && (
              <Badge className="bg-brand text-brand-foreground" style={{ fontWeight: 700, fontSize: 11 }}>مميز</Badge>
            )}
            {hasDiscount && product.discount_percentage != null && (
              <Badge className="bg-destructive text-destructive-foreground" style={{ fontWeight: 700, fontSize: 11 }}>
                خصم {product.discount_percentage}%
              </Badge>
            )}
            {product.stock <= 0 && (
              <Badge variant="destructive" style={{ fontSize: 11 }}>نفذ المخزون</Badge>
            )}
            {product.stock > 0 && product.stock <= 2 && (
              <Badge className="bg-orange-600 text-white" style={{ fontSize: 11 }}>آخر القطع</Badge>
            )}
          </div>
        </div>

        {/* ── تفاصيل المنتج ── */}
        <div className="border-t border-border" style={{ padding: '14px 16px 16px', textAlign: 'right' }}>
          <h3 className="cc-title" style={{
            fontSize: 16, fontWeight: 700,
            marginBottom: product.subtitle ? 2 : 4, lineHeight: 1.3,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {product.titleAr}
          </h3>

          {/* ✅ subtitle — يظهر فقط لو موجود */}
          {product.subtitle ? (
            <p className="text-muted-foreground" style={{
              fontSize: 12,
              marginBottom: 6, lineHeight: 1.3,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {product.subtitle}
            </p>
          ) : null}

          <p className="text-highlight" style={{ fontSize: 13, marginBottom: 10, fontStyle: 'italic' }}>
            {product.artistAr || '—'}
          </p>
          <div style={{ height: 1, background: 'linear-gradient(90deg, hsl(var(--border)), transparent)', marginBottom: 10 }} />
          {(product.category || (product as any).year) && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              {product.category ? (
                <span className="border border-highlight/30 bg-highlight/10 text-highlight" style={{
                  fontSize: 10,
                  padding: '3px 9px', letterSpacing: 0.5,
                }}>
                  {(product as any).category_ar || product.category}
                </span>
              ) : <span />}
              {(product as any).year && (
                <span className="text-muted-foreground" style={{ fontSize: 11 }}>{(product as any).year}</span>
              )}
            </div>
          )}
          {(product.sizeAr || product.mediumAr || (product as any).medium_ar) && (
            <div className="text-muted-foreground" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12, fontSize: 11, flexWrap: 'wrap' }}>
              {product.sizeAr && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span>📐</span> {product.sizeAr}
                </span>
              )}
              {product.sizeAr && (product.mediumAr || (product as any).medium_ar) && (
                <span className="text-border">•</span>
              )}
              {(product.mediumAr || (product as any).medium_ar) && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span>🎨</span> {product.mediumAr || (product as any).medium_ar}
                </span>
              )}
            </div>
          )}
          {product.stock > 0 && (product as any).offer_ends_at && (
            <div style={{ marginBottom: 8 }}>
              <OfferCountdown endsAt={(product as any).offer_ends_at} variant="compact" />
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {hasDiscount && (
                <span className="text-muted-foreground" style={{ fontSize: 12, textDecoration: 'line-through' }}>
                  {formatPrice(product.old_price as number)}
                </span>
              )}
              <span className="cc-price" style={{ fontSize: 20, fontWeight: 800, letterSpacing: -0.5 }}>
                {formatPrice(product.price)}
              </span>
            </div>
            {product.stock > 0 && (
              <span className="border border-green-600/25 bg-green-600/10 text-green-700 dark:text-green-400" style={{
                fontSize: 11,
                padding: '2px 8px',
              }}>
                متوفر
              </span>
            )}
          </div>
        </div>

      </div>
    </Link>
  )
}
