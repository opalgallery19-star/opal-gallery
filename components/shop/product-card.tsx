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
import { frameCss, imageCss, type ProductCardOverrides, type ResolvedCardSettings } from '@/lib/card-settings'
import { useCardSettings } from '@/lib/use-card-settings'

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
  const cs = useCardSettings('shop', product.card_settings?.shop, settings)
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
      <div style={{
        background: cs.cardBg ?? '#FFFFFF',
        border: '1px solid #E0D5B0',
        overflow: 'hidden',
        ...(cs.radius !== undefined ? { borderRadius: cs.radius } : {}),
        transition: 'transform 0.3s, box-shadow 0.3s',
      }}
        className="group-hover:-translate-y-1 group-hover:shadow-xl"
      >

        {/* ── الصورة ── */}
        <div style={{ position: 'relative', overflow: 'hidden', background: '#f5f0e8', ...frameCss(cs) }}>

          {/* البرواز */}
          <div style={{
            position: 'absolute', inset: 0, zIndex: 2,
            border: frameStyle.border,
            boxShadow: frameStyle.shadow,
            pointerEvents: 'none',
          }} />

          {/* الصورة */}
          <div
            className={cs.hoverZoom ? 'group-hover:scale-105' : undefined}
            style={{ position: 'absolute', inset: 0, transition: 'transform 0.5s' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.image}
              alt={product.titleAr}
              style={{
                width: '100%', height: '100%',
                display: 'block',
                ...imageCss(cs),
              }}
            />
          </div>

          {/* زر المفضلة — أعلى اليسار */}
          <button
            onClick={toggleWishlist}
            disabled={wishlistLoading}
            style={{
              position: 'absolute', top: 10, left: 10, zIndex: 5,
              width: 36, height: 36, borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: isWishlisted ? 'rgba(220,38,38,0.92)' : 'rgba(255,255,255,0.88)',
              border: isWishlisted ? '2px solid #dc2626' : '2px solid rgba(201,168,76,0.4)',
              cursor: wishlistLoading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
              boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
            }}
            aria-label={isWishlisted ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
          >
            <Heart
              size={16}
              style={{
                color: isWishlisted ? '#fff' : '#C9A84C',
                fill: isWishlisted ? '#fff' : 'none',
                transition: 'all 0.2s',
                transform: wishlistLoading ? 'scale(0.8)' : 'scale(1)',
              }}
            />
          </button>

          {/* overlay — زر السلة */}
          <div style={{
            position: 'absolute', inset: 0, zIndex: 3,
            background: 'linear-gradient(to top, rgba(10,23,41,0.75) 0%, transparent 50%)',
            opacity: 0, transition: 'opacity 0.3s',
            display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
            paddingBottom: 16,
          }}
            className="group-hover:opacity-100"
          >
            <button
              onClick={handleAddToCart}
              style={{
                background: product.stock <= 0 ? '#888' : '#C9A84C',
                color: '#0A1729', border: 'none',
                padding: '10px 24px', fontWeight: 700, fontSize: 13,
                cursor: product.stock <= 0 ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', gap: 8,
                letterSpacing: 0.5, fontFamily: 'inherit',
              }}
            >
              <ShoppingCart size={15} />
              {product.stock <= 0 ? 'نفذ المخزون' : 'أضف للسلة'}
            </button>
          </div>

          {/* Badges */}
          <div style={{ position: 'absolute', top: 10, right: 10, zIndex: 4, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
            {product.featured && (
              <Badge style={{ background: '#C9A84C', color: '#0A1729', fontWeight: 700, fontSize: 11 }}>مميز</Badge>
            )}
            {hasDiscount && product.discount_percentage != null && (
              <Badge style={{ background: '#dc2626', color: '#fff', fontWeight: 700, fontSize: 11 }}>
                خصم {product.discount_percentage}%
              </Badge>
            )}
            {product.stock <= 0 && (
              <Badge variant="destructive" style={{ fontSize: 11 }}>نفذ المخزون</Badge>
            )}
            {product.stock > 0 && product.stock <= 2 && (
              <Badge style={{ background: '#ea580c', color: '#fff', fontSize: 11 }}>آخر القطع</Badge>
            )}
          </div>
        </div>

        {/* ── تفاصيل المنتج ── */}
        <div style={{ padding: '14px 16px 16px', textAlign: 'right', borderTop: '1px solid #f0ead8' }}>
          <h3 style={{
            fontFamily: 'serif', fontSize: 16, fontWeight: 700, color: cs.titleColor ?? '#0D1F3C',
            marginBottom: product.subtitle ? 2 : 4, lineHeight: 1.3,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            {product.titleAr}
          </h3>

          {/* ✅ subtitle — يظهر فقط لو موجود */}
          {product.subtitle ? (
            <p style={{
              fontSize: 12, color: '#0A1729', opacity: 0.55,
              marginBottom: 6, lineHeight: 1.3,
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}>
              {product.subtitle}
            </p>
          ) : null}

          <p style={{ fontSize: 13, color: '#A07830', marginBottom: 10, fontStyle: 'italic' }}>
            {product.artistAr || '—'}
          </p>
          <div style={{ height: 1, background: 'linear-gradient(90deg, #E0D5B0, transparent)', marginBottom: 10 }} />
          {(product.category || (product as any).year) && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              {product.category ? (
                <span style={{
                  fontSize: 10, color: '#A07830',
                  background: 'rgba(201,168,76,0.1)',
                  border: '1px solid rgba(201,168,76,0.3)',
                  padding: '3px 9px', letterSpacing: 0.5,
                }}>
                  {(product as any).category_ar || product.category}
                </span>
              ) : <span />}
              {(product as any).year && (
                <span style={{ fontSize: 11, color: '#999' }}>{(product as any).year}</span>
              )}
            </div>
          )}
          {(product.sizeAr || product.mediumAr || (product as any).medium_ar) && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12, fontSize: 11, color: '#888', flexWrap: 'wrap' }}>
              {product.sizeAr && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ color: '#C9A84C' }}>📐</span> {product.sizeAr}
                </span>
              )}
              {product.sizeAr && (product.mediumAr || (product as any).medium_ar) && (
                <span style={{ color: '#ddd' }}>•</span>
              )}
              {(product.mediumAr || (product as any).medium_ar) && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span style={{ color: '#C9A84C' }}>🎨</span> {product.mediumAr || (product as any).medium_ar}
                </span>
              )}
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {hasDiscount && (
                <span style={{ fontSize: 12, color: '#aaa', textDecoration: 'line-through' }}>
                  {formatPrice(product.old_price as number)}
                </span>
              )}
              <span style={{ fontSize: 20, fontWeight: 800, color: cs.priceColor ?? '#C9A84C', letterSpacing: -0.5 }}>
                {formatPrice(product.price)}
              </span>
            </div>
            {product.stock > 0 && (
              <span style={{
                fontSize: 11, color: '#16a34a',
                background: 'rgba(22,163,74,0.08)',
                border: '1px solid rgba(22,163,74,0.2)',
                padding: '2px 8px',
              }}>
                متوفر ({product.stock})
              </span>
            )}
          </div>
        </div>

      </div>
    </Link>
  )
}
