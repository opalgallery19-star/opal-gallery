'use client'

import { useState, useEffect, useMemo, Suspense } from 'react'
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
    const prices = products.map(p => p.price)
    return {
      minPrice: Math.min(...prices) || 0,
      maxPrice: Math.max(...prices) || 10000,
    }
  }, [products])

  const filteredProducts = useMemo(() => {
    let result = [...products]

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      result = result.filter(p =>
        p.titleAr.toLowerCase().includes(query) ||
        p.title.toLowerCase().includes(query) ||
        p.artistAr.toLowerCase().includes(query) ||
        p.descriptionAr.toLowerCase().includes(query)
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
    setPriceRange([minPrice, maxPrice])
    setSortBy('featured')
  }

  const hasActiveFilters = searchQuery || selectedCategories.length > 0 || selectedSizes.length > 0 ||
    selectedArtists.length > 0 || selectedColors.length > 0 || priceRange[0] > minPrice || priceRange[1] < maxPrice

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('ar-EG', {
      style: 'currency', currency: 'EGP', maximumFractionDigits: 0,
    }).format(price)

  const FiltersContent = () => (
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

      {/* التصنيفات */}
      <div>
        <Label className="mb-3 block">التصنيفات</Label>
        {dynamicCategories.length === 0 ? (
          <p className="text-xs text-muted-foreground">لا توجد تصنيفات بعد</p>
        ) : (
          <div className="space-y-2">
            {dynamicCategories.map((category) => (
              <div key={category.id} className="flex items-center gap-2">
                <Checkbox
                  id={`cat-${category.id}`}
                  checked={selectedCategories.includes(category.id)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedCategories([...selectedCategories, category.id])
                    } else {
                      setSelectedCategories(selectedCategories.filter(c => c !== category.id))
                    }
                  }}
                />
                <label htmlFor={`cat-${category.id}`} className="text-sm cursor-pointer">
                  {category.nameAr}
                </label>
              </div>
            ))}
          </div>
        )}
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
                  border: isSelected ? '2px solid #C9A84C' : '2px solid rgba(0,0,0,0.12)',
                  boxShadow: isSelected ? '0 0 0 2px rgba(201,168,76,0.35)' : 'none',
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
          onValueChange={(value) => setPriceRange(value as [number, number])}
          min={minPrice}
          max={maxPrice}
          step={100}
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
    <div className="min-h-screen flex flex-col" style={{ background: '#F8F4EA' }}>
      <Header />

      <main className="flex-1">

        {/* ── SHOP HEADER ── */}
        <div style={{
          background: '#0A1729',
          borderBottom: '3px solid #C9A84C',
          padding: '2rem',
          display: 'flex',
          alignItems: 'center',
          gap: 20,
        }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%' }}>
            <Image src="logo.png" alt="Opal Gallery" width={60} height={60} className="object-cover w-full h-full" />
          </div>
          <div>
            <div style={{
              fontFamily: 'serif', fontSize: '1.6rem',
              fontWeight: 700, color: '#F5F0E0', letterSpacing: 1,
            }}>
              Opal Gallery — المتجر
            </div>
            <div style={{ fontSize: 13, color: 'rgba(201,168,76,0.8)', marginTop: 4 }}>
              اكتشف مجموعتنا من {products.length} لوحة فنية راقية
            </div>
          </div>
        </div>

        {/* خط ذهبي */}
        <div style={{ height: 1, background: 'linear-gradient(90deg, #F8F4EA, #C9A84C, #F8F4EA)' }} />

        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col lg:flex-row gap-8">

            {/* ── SIDEBAR ── */}
            <aside className="hidden lg:block w-64 flex-shrink-0">
              <div style={{
                position: 'sticky', top: 90,
                background: '#FFFFFF',
                border: '1px solid #E0D5B0',
              }}>
                <div style={{
                  background: '#0A1729',
                  padding: '1rem 1.5rem',
                  borderBottom: '2px solid #C9A84C',
                }}>
                  <span style={{
                    fontFamily: 'serif', fontSize: 11,
                    letterSpacing: 4, color: '#C9A84C', fontWeight: 700,
                  }}>
                    F I L T E R S
                  </span>
                </div>
                <div style={{ padding: '1.5rem' }}>
                  <FiltersContent />
                </div>
              </div>
            </aside>

            {/* ── MAIN GRID ── */}
            <div className="flex-1">

              {/* sort bar */}
              <div style={{
                display: 'flex', alignItems: 'center',
                justifyContent: 'space-between',
                background: '#FFFFFF',
                border: '1px solid #E0D5B0',
                padding: '12px 20px',
                marginBottom: 24,
              }}>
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
                        <FiltersContent />
                      </div>
                    </SheetContent>
                  </Sheet>

                  <span style={{ fontSize: 13, color: '#888' }}>
                    {filteredProducts.length} نتيجة
                    {/* ✅ إشارة بصرية عند تفعيل "وصل حديثاً" */}
                    {sortBy === 'new-arrivals' && (
                      <span style={{
                        marginRight: 8,
                        display: 'inline-flex', alignItems: 'center', gap: 4,
                        background: 'rgba(10,23,41,0.07)',
                        border: '1px solid rgba(201,168,76,0.3)',
                        color: '#A07830', fontSize: 11,
                        padding: '2px 8px',
                      }}>
                        ✦ المضاف حديثاً فقط
                      </span>
                    )}
                  </span>
                </div>

                {/* ✅ Select مع خيار "المضاف حديثاً" */}
                <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortOption)}>
                  <SelectTrigger style={{
                    width: 220,
                    background: '#F8F4EA',
                    border: '1px solid #E0D5B0',
                    color: '#0D1F3C',
                  }}>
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

              {/* products grid */}
              <div
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1"
                style={{ background: 'rgba(201,168,76,0.15)' }}
              >
                {filteredProducts.length === 0 ? (
                  <div className="col-span-3 text-center py-20" style={{ color: '#888', background: '#F8F4EA' }}>
                    {sortBy === 'new-arrivals'
                      ? 'لا توجد منتجات مضافة حديثاً حالياً'
                      : 'لا توجد منتجات مطابقة'
                    }
                  </div>
                ) : (
                  filteredProducts.map((product) => (
                    <div key={product.id} style={{ background: '#FFFFFF' }}>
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
    <Suspense fallback={<div>Loading...</div>}>
      <ShopContent />
    </Suspense>
  )
}
