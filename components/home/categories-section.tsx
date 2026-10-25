'use client'

import Link from 'next/link'
import Image from 'next/image'
import { ArrowLeft, ChevronLeft } from 'lucide-react'
import { cn } from '@/lib/utils'
import { cardColorVars, frameCss, imageCss, resolveCardSettings, type ResolvedCardSettings } from '@/lib/card-settings'
import { useGlobalCardSettings, useCategoryOverride } from '@/lib/use-card-settings'

export type HomeCategory = { id: string; nameAr: string; image?: string | null }

/**
 * كارت قسم واحد. الإعدادات: الافتراضي ← إعدادات كل الأقسام ← تخصيص القسم ده لوحده
 * (من /admin/cards ← «كل قسم لوحده»)، والصورة ممكن الأدمن يختارها أو يرفع غيرها.
 * `settings` = معاينة الأدمن (إعدادات جاهزة بدل ما تتقرا من الداتابيز).
 */
export function CategoryCard({ category: c, settings }: { category: HomeCategory; settings?: ResolvedCardSettings }) {
  const global = useGlobalCardSettings('category')
  const override = useCategoryOverride(c.id)
  const cs = settings ?? resolveCardSettings('category', global, override)
  const image = cs.image ?? c.image

  return (
    <Link
      href={`/shop?category=${encodeURIComponent(c.id)}`}
      className="cc-bg group flex h-full flex-col gap-3 rounded-xl border border-border p-2.5 shadow-sm transition duration-300 hover:border-highlight/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:hover:-translate-y-0.5"
      style={{
        ...cardColorVars(cs),
        ...(cs.radius !== undefined ? { borderRadius: cs.radius } : {}),
      }}
    >
      <div className="cc-img-bg relative overflow-hidden rounded-lg" style={frameCss(cs)}>
        {image && (
          <div
            className={cn(
              'absolute inset-0',
              cs.hoverZoom && 'transition-transform duration-700 motion-reduce:transition-none group-hover:scale-105',
            )}
          >
            <Image
              src={image}
              alt=""
              fill
              loading="lazy"
              sizes="(max-width: 640px) 144px, (max-width: 1024px) 160px, 14vw"
              style={imageCss(cs)}
            />
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 px-1 pb-0.5">
        <span className="cc-title truncate text-sm font-bold">{c.nameAr}</span>
        <ChevronLeft className="h-4 w-4 flex-shrink-0 text-highlight" aria-hidden />
      </div>
    </Link>
  )
}

/**
 * تسوق حسب القسم — التصنيفات الحقيقية من المنتجات، وصورة كل تصنيف = صورة أحدث لوحة فيه
 * (إلا لو الأدمن اختار صورة تانية للقسم). موبايل: صف بسكرول أفقي (snap)، كمبيوتر: شبكة تتوزع على العرض.
 * `settings` بيتستخدم في معاينة الأدمن بس: بيطبّق نفس الإعدادات على كل الكروت.
 */
export function CategoriesSection({ categories, settings }: { categories: HomeCategory[]; settings?: ResolvedCardSettings }) {
  if (categories.length === 0) return null

  return (
    <section aria-labelledby="categories-title" className="mx-auto w-full max-w-7xl px-4 pt-10 sm:px-6 lg:px-8 lg:pt-14">
      <div className="mb-6 flex items-end justify-between gap-3">
        <div>
          <h2 id="categories-title" className="text-2xl font-extrabold text-foreground sm:text-3xl">
            تسوق حسب القسم
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
            اختر من بين مجموعة متنوعة من الأساليب والمواضيع التي تناسب ذوقك
          </p>
        </div>
        <Link
          href="/shop"
          className="inline-flex flex-shrink-0 items-center gap-2 rounded-sm text-sm font-medium text-highlight transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          عرض الكل
          <ArrowLeft className="h-4 w-4" aria-hidden />
        </Link>
      </div>

      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0">
        {categories.map((c) => (
          <li key={c.id} className="w-36 flex-shrink-0 snap-start sm:w-40 lg:w-auto">
            <CategoryCard category={c} settings={settings} />
          </li>
        ))}
      </ul>
    </section>
  )
}
