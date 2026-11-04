// app/shop/[id]/page.tsx
//
// ✅ Server Component (بدون 'use client') — عشان نقدر نعمل generateMetadata
//    (عنوان ووصف مخصوصين لكل لوحة يظهروا في جوجل ولما تتشارك اللينك على
//    واتساب/فيسبوك) وكمان نضيف Structured Data (schema.org/Product) عشان
//    جوجل يقدر يعرض السعر والتقييم جنب نتيجة البحث.
//
// الجزء التفاعلي (الصور، السلة، المراجعات، إلخ) لسه زي ما هو بالظبط في
// product-detail-client.tsx — الملف ده بس بيجيب بيانات المنتج مرة واحدة
// على السيرفر عشان الـ metadata، وبيمررها لواجهة العميل.

import type { Metadata } from 'next'
import { createClient } from '@supabase/supabase-js'
import { SITE_URL } from '@/lib/site-url'
import ProductDetailClient from './product-detail-client'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

type ProductSeoRow = {
  id: string
  title_ar: string | null
  description_ar: string | null
  price: number | null
  image: string | null
  category_ar: string | null
  stock: number | null
  seo_title: string | null
  seo_description: string | null
  seo_keywords: string | null
  offer_ends_at: string | null
}

async function fetchProductForSeo(id: string): Promise<ProductSeoRow | null> {
  if (!supabaseUrl || !supabaseAnonKey) return null
  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey)
    const { data } = await supabase
      .from('products')
      .select('id, title_ar, description_ar, price, image, category_ar, stock, seo_title, seo_description, seo_keywords, offer_ends_at')
      .eq('id', id)
      .single()
    return data ?? null
  } catch {
    return null
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  const product = await fetchProductForSeo(id)

  if (!product) {
    return {
      title: 'اللوحة غير موجودة | Opal Gallery',
      description: 'اللوحة اللي بتدور عليها مش متاحة حالياً في Opal Gallery.',
    }
  }

  // ✅ SEO: لو الأدمن كتب عنوان/وصف مخصوص بنستخدمه، غير كده بنرجع للاسم والوصف العاديين
  const seoTitle = product.seo_title?.trim()
  const title = seoTitle
    ? (/opal/i.test(seoTitle) ? seoTitle : `${seoTitle} | Opal Gallery`)
    : `${product.title_ar || 'لوحة فنية'} | Opal Gallery`
  const keywords = product.seo_keywords
    ? product.seo_keywords.split(/[,،\n]/).map(k => k.trim()).filter(Boolean)
    : undefined
  const rawDescription =
    product.seo_description?.trim() ||
    product.description_ar ||
    `تسوّق ${product.title_ar || 'هذه اللوحة'} من مجموعة Opal Gallery الفنية.`
  const description =
    rawDescription.length > 160 ? rawDescription.slice(0, 157) + '…' : rawDescription
  const url = `${SITE_URL}/shop/${product.id}`
  const images = product.image ? [{ url: product.image }] : undefined

  return {
    title,
    description,
    keywords,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: 'website',
      images,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: product.image ? [product.image] : undefined,
    },
  }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const product = await fetchProductForSeo(id)

  // ✅ Structured Data (schema.org/Product) — بيدي جوجل معلومات منظمة عن
  // المنتج (السعر، التوفر) عشان يقدر يعرضها كـ Rich Result في نتائج البحث.
  const jsonLd = product
    ? {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.title_ar || undefined,
        description: product.seo_description?.trim() || product.description_ar || undefined,
        keywords: product.seo_keywords?.trim() || undefined,
        image: product.image ? [product.image] : undefined,
        category: product.category_ar || undefined,
        brand: {
          '@type': 'Brand',
          name: 'Opal Gallery',
        },
        offers: {
          '@type': 'Offer',
          url: `${SITE_URL}/shop/${product.id}`,
          priceCurrency: 'EGP',
          price: product.price ?? undefined,
          priceValidUntil:
            product.offer_ends_at && new Date(product.offer_ends_at).getTime() > Date.now()
              ? product.offer_ends_at
              : undefined,
          availability:
            product.stock && product.stock > 0
              ? 'https://schema.org/InStock'
              : 'https://schema.org/OutOfStock',
        },
      }
    : null

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <ProductDetailClient id={id} />
    </>
  )
}
