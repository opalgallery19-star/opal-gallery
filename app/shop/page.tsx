'use client'

import { useState, useEffect, useMemo, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { ProductCard } from '@/components/shop/product-card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Slider } from '@/components/ui/slider'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Separator } from '@/components/ui/separator'
import { Search, SlidersHorizontal, X } from 'lucide-react'
import { sizes, getUniqueArtists } from '@/lib/mock-data'
import { supabase } from '@/lib/supabase'
import { PAINTING_COLORS } from '@/lib/colors'
import Image from 'next/image'

// ✅ إضافة 'new-arrivals' كـ SortOption
type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'newest' | 'new-arrivals'

function ShopContent() {
  const searchParams = useSearchParams()

  const [products, setProducts] = useState<any[]>([])
  const [dynamicCategories, setDynamicCategories] = useState<{ id: string; nameAr: string }[]>([])

  useEffect(() => {
    const fetchProducts = async () => {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Supabase Error:', error)
        return
      }

      const mappedProducts = (data || []).map((p) => ({
        ...p,
        titleAr: p.title_ar || '',
        artistAr: p.artist_ar || '',
        descriptionAr: p.description_ar || '',
        createdAt: p.created_at,
        dominantColors: p.dominant_colors || [],
      }))

      setProducts(mappedProducts)

      const seen = new Set<string>()
      const cats: { id: string; nameAr: string }[] = []
      mappedProducts.forEach(p => {
        const catId   = (p.category    || '').trim()
        const catName = (p.category_ar || p.category || '').trim()
        if (catId && !seen.has(catId)) {
          seen.add(catId)
          cats.push({ id: catId, nameAr: catName })
        }
      })
      setDynamicCategories(cats)
    }

    fetchProducts()
  }, [])

  // ✅ قراءة q من URL params (لو جاي من خانة البحث في الهيدر: /shop?q=...)
  // قبل كده كانت الحالة بتتصفّر دايمًا فالبحث من الهيدر ما كنش بيعمل حاجة.
  const [searchQuery, setSearchQuery] = useState(
    searchParams.get('q') ? decodeURIComponent(searchParams.get('q')!) : ''
  )
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    searchParams.get('category') ? [decodeURIComponent(searchParams.get('category')!)] : []
  )
  const [selectedSizes, setSelectedSizes] = useState<string[]>([])
  const [selectedArtists, setSelectedArtists] = useState<string[]>([])
  const [selectedColors, setSelectedColors] = useState<string[]>([])
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 10000])

  // ✅ قراءة sort من URL params (لو جاي من رابط "وصل حديثاً")
  const [sortBy, setSortBy] = useState<SortOption>(
    (searchParams.get('sort') as SortOption) || 'featured'
  )

  const artists = useMemo(() => getUniqueArtists(products), [products])

  const { minPrice, maxPrice } = useMemo(() => {
    const prices = products.map(p => Number(p.price)).filter(n => Number.isFinite(n))
    if (prices.length === 0) return { minPrice: 0, maxPrice: 10000 }
    return {
      minPrice: Math.floor(Math.min(...prices)),
      maxPrice: Math.ceil(Math.max(...prices)),
    }
  }, [products])

  // أول ما المنتجات تتحمل، نظبط نطاق السعر على الأسعار الحقيقية
  // (قبل كده كان ثابت 0–10000 فأي لوحة أغلى من كده كانت بتختفي من المتجر)
  const priceRangeTouched = useRef(false)
  useEffect(() => {
    if (!priceRangeTouched.current && products.length > 0) setPriceRange([minPrice, maxPrice])
  }, [products.length, minPrice, maxPrice])

  const filteredProducts = useMemo(() => {
    let result = [...products]

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(p =>
        (p.titleAr || '').toLowerCase().includes(query) ||
        (p.title || '').toLowerCase().includes(query) ||
        (p.artistAr || '').toLowerCase().includes(query) ||
        (p.descriptionAr || '').toLowerCase().includes(query)
      )
    }

    if (selectedCategories.length > 0) {
      result = result.filter(p => selectedCategories.includes(p.category))
    }

    if (selectedSizes.length > 0) {
      result = result.filter(p => {
        const sizeMatch = p.size?.match(/(\d+)/)
        if (!sizeMatch) return false
        const width = parseInt(sizeMatch[1])
        return selectedSizes.some(sizeId => {
          const sizeConfig = sizes.find(s => s.id === sizeId)
          if (!sizeConfig) return false
          return width >= sizeConfig.range[0] && width < sizeConfig.range[1]
        })
      })
    }

    if (selectedArtists.length > 0) {
      result = result.filter(p => selectedArtists.includes(p.artist))
    }

    if (selectedColors.length > 0) {
      result = result.filter(p =>
        Array.isArray(p.dominantColors) &&
        p.dominantColors.some((c: string) => selectedColors.includes(c))
      )
    }

    result = result.filter(p => p.price >= priceRange[0] && p.price <= priceRange[1])

    switch (sortBy) {
      case 'price-asc':
        result.sort((a, b) => a.price - b.price)
        break
      case 'price-desc':
        result.sort((a, b) => b.price - a.price)
        break
      case 'newest':
        result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        break
      // ✅ فلتر المضاف حديثاً
      case 'new-arrivals':
        result = result.filter(p => p.is_new === true)
        result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        break
      case 'featured':
      default:
        result.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0))
    }

    return result
  }, [products, searchQuery, selectedCategories, selectedSizes, selectedArtists, selectedColors, priceRange, sortBy])

  const clearFilters = () => {
    setSearchQuery('')
    setSelectedCategories([])
    setSelectedSizes([])
    setSelectedArtists([])
    setSelectedColors([])
    priceRangeTouched.current = false
    setPriceRange([minPrice, maxPrice])
    setSortBy('featured')
  }

  const hasActiveFilters = searchQuery || selectedCategories.length > 0 || selectedSizes.length > 0 ||
    selectedArtists.length > 0 || selectedColors.length > 0 || priceRange[0] > minPrice || priceRange[1] < maxPrice

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ar-EG', {
      style: 'currency', currency: 'EGP', maximumFractionDigits: 0,
    }).format(price)

  // عنصر JSX عادي (مش component) — لو كان component جوه الـ render كانت خانة البحث بتفقد الفوكس مع كل حرف
  const filtersContent = (
    <div className="space-y-6">
      {/* البحث */}
      <div>
        <Label className="mb-2 block">البحث</Label>
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="ابحث عن لوحة..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pr-10"
          />
        </div>
      </div>

      <Separator />

      {/* البحث بالألوان */}
      <div>
        <Label className="mb-3 block">البحث بالألوان</Label>
        <div className="flex flex-wrap gap-2">
          {PAINTING_COLORS.map((color) => {
            const isSelected = selectedColors.includes(color.id)
            return (
              <button
                key={color.id}
                type="button"
                onClick={() => {
                  setSelectedColors(
                    isSelected
                      ? selectedColors.filter((id) => id !== color.id)
                      : [...selectedColors, color.id]
                  )
                }}
                title={color.label}
                aria-label={color.label}
                className="w-8 h-8 rounded-full transition-transform"
                style={{
                  backgroundColor: color.hex,
                  border: isSelected ? '2px solid hsl(var(--highlight))' : '2px solid hsl(var(--border))',
                  boxShadow: isSelected ? '0 0 0 2px hsl(var(--highlight) / 0.35)' : 'none',
                  transform: isSelected ? 'scale(1.12)' : 'scale(1)',
                }}
              />
            )
          })}
        </div>
        {selectedColors.length > 0 && (
          <p className="text-xs text-muted-foreground mt-2">
            {selectedColors.length} لون محدد
          </p>
        )}
      </div>

      <Separator />

      {/* نطاق السعر */}
      <div>
        <Label className="mb-3 block">نطاق السعر</Label>
        <Slider
          value={priceRange}
          onValueChange={(value) => {
            priceRangeTouched.current = true
            setPriceRange(value as [number, number])
          }}
          min={minPrice}
          max={Math.max(maxPrice, minPrice + 1)}
          step={50}
          className="mb-4"
        />
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{formatPrice(priceRange[0])}</span>
          <span>{formatPrice(priceRange[1])}</span>
        </div>
      </div>

      <Separator />

      {/* الحجم */}
      <div>
        <Label className="mb-3 block">الحجم</Label>
        <div className="space-y-2">
          {sizes.map((size) => (
            <div key={size.id} className="flex items-center gap-2">
              <Checkbox
                id={`size-${size.id}`}
                checked={selectedSizes.includes(size.id)}
                onCheckedChange={(checked) => {
                  if (checked) {
                    setSelectedSizes([...selectedSizes, size.id])
                  } else {
                    setSelectedSizes(selectedSizes.filter(s => s !== size.id))
                  }
                }}
              />
              <label htmlFor={`size-${size.id}`} className="text-sm cursor-pointer">
                {size.nameAr}
              </label>
            </div>
          ))}
        </div>
      </div>

      <Separator />

      {/* الفنان */}
      <div>
        <Label className="mb-3 block">الفنان</Label>
        <div className="space-y-2">
          {artists.map((artist) => (
            <div key={artist.id} className="flex items-center gap-2">
              <Checkbox
                id={`artist-${artist.id}`}
                checked={selectedArtists.includes(artist.id)}
                onCheckedChange={(checked) => {
                  if (checked) {
                    setSelectedArtists([...selectedArtists, artist.id])
                  } else {
                    setSelectedArtists(selectedArtists.filter(a => a !== artist.id))
                  }
                }}
              />
              <label htmlFor={`artist-${artist.id}`} className="text-sm cursor-pointer">
                {artist.nameAr}
              </label>
            </div>
          ))}
        </div>
      </div>

      {hasActiveFilters && (
        <>
          <Separator />
          <Button variant="outline" onClick={clearFilters} className="w-full">
            <X className="ml-2 h-4 w-4" />
            مسح الفلاتر
          </Button>
        </>
      )}
    </div>
  )

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Header />

      <main className="flex-1">

        {/* ── SHOP HEADER ── */}
        <div className="border-b border-border bg-card">
          <div className="mx-auto flex max-w-7xl items-center gap-5 px-4 py-8 sm:px-6 lg:px-8">
            <div className="h-[60px] w-[60px] flex-shrink-0 overflow-hidden rounded-full border border-border bg-muted">
              <Image src="/logo.png" alt="Opal Gallery" width={60} height={60} className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl font-extrabold text-foreground sm:text-2xl">
                Opal Gallery — المتجر
              </h1>
              <p className="mt-1 text-sm text-highlight">
                اكتشف مجموعتنا من {products.length} لوحة فنية راقية
              </p>
            </div>
          </div>
        </div>

        {/* خط ذهبي */}
        <div style={{ height: 1, background: 'linear-gradient(90deg, transparent, hsl(var(--highlight)), transparent)' }} />

        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row gap-8">

            {/* ── SIDEBAR ── */}
            <aside className="hidden lg:block w-64 flex-shrink-0">
              <div className="sticky top-[90px] border border-border bg-card">
                <div className="border-b-2 border-highlight bg-secondary px-6 py-4">
                  <span className="text-[11px] font-bold tracking-[4px] text-highlight">
                    F I L T E R S
                  </span>
                </div>
                <div style={{ padding: '1.5rem' }}>
                  {filtersContent}
                </div>
              </div>
            </aside>

            {/* ── MAIN GRID ── */}
            <div className="flex-1">

              {/* sort bar */}
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border border-border bg-card px-5 py-3">
                <div className="flex items-center gap-4">
                  <Sheet>
                    <SheetTrigger asChild>
                      <Button variant="outline" size="sm" className="lg:hidden">
                        <SlidersHorizontal className="ml-2 h-4 w-4" />
                        الفلاتر
                        {hasActiveFilters && <span className="mr-2 w-2 h-2 rounded-full bg-primary" />}
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="right" className="w-80">
                      <SheetHeader><SheetTitle>الفلاتر</SheetTitle></SheetHeader>
                      <div className="mt-6 overflow-y-auto max-h-[calc(100vh-8rem)]">
                        {filtersContent}
                      </div>
                    </SheetContent>
                  </Sheet>

                  <span className="text-[13px] text-muted-foreground">
                    {filteredProducts.length} نتيجة
                    {/* ✅ إشارة بصرية عند تفعيل "وصل حديثاً" */}
                    {sortBy === 'new-arrivals' && (
                      <span className="mr-2 inline-flex items-center gap-1 border border-highlight/30 bg-highlight/10 px-2 py-0.5 text-[11px] text-highlight">
                        ✦ المضاف حديثاً فقط
                      </span>
                    )}
                  </span>
                </div>

                {/* ✅ Select مع خيار "المضاف حديثاً" */}
                <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortOption)}>
                  <SelectTrigger className="w-full border-border bg-background text-foreground sm:w-[220px]">
                    <SelectValue placeholder="الترتيب" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="featured">المميزة أولاً</SelectItem>
                    <SelectItem value="newest">الأحدث</SelectItem>
                    <SelectItem value="new-arrivals">🆕 المضاف حديثاً</SelectItem>
                    <SelectItem value="price-asc">السعر: من الأقل للأعلى</SelectItem>
                    <SelectItem value="price-desc">السعر: من الأعلى للأقل</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* ── الأصناف: اختيار صنف بيخلي باقي اللوحات تختفي ── */}
              {dynamicCategories.length > 0 && (
                <div className="mb-6 -mx-1 flex gap-2 overflow-x-auto px-1 pb-2" role="tablist" aria-label="الأصناف">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selectedCategories.length === 0}
                    onClick={() => setSelectedCategories([])}
                    className={`flex-shrink-0 border px-4 py-2 text-sm font-medium transition-colors ${
                      selectedCategories.length === 0
                        ? 'border-highlight bg-highlight text-background'
                        : 'border-border bg-card text-foreground/85 hover:border-highlight hover:text-highlight'
                    }`}
                  >
                    الكل
                  </button>
                  {dynamicCategories.map((category) => {
                    const active = selectedCategories.length === 1 && selectedCategories[0] === category.id
                    return (
                      <button
                        key={category.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedCategories(active ? [] : [category.id])}
                        className={`flex-shrink-0 border px-4 py-2 text-sm font-medium transition-colors ${
                          active
                            ? 'border-highlight bg-highlight text-background'
                            : 'border-border bg-card text-foreground/85 hover:border-highlight hover:text-highlight'
                        }`}
                      >
                        {category.nameAr}
                      </button>
                    )
                  })}
                </div>
              )}

              {/* products grid */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredProducts.length === 0 ? (
                  <div className="col-span-full bg-background py-20 text-center text-muted-foreground">
                    {sortBy === 'new-arrivals'
                      ? 'لا توجد منتجات مضافة حديثاً حالياً'
                      : 'لا توجد منتجات مطابقة'
                    }
                  </div>
                ) : (
                  filteredProducts.map((product) => (
                    <div key={product.id}>
                      <ProductCard product={product} />
                    </div>
                  ))
                )}
              </div>

            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-background"><div className="h-10 w-10 animate-spin rounded-full border-2 border-border border-t-highlight" role="status" aria-label="جاري التحميل" /></div>}>
      <ShopContent />
    </Suspense>
  )
}
