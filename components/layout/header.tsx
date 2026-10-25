'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useAuthStore, useCartStore } from '@/lib/store'
import { useWishlistItems } from '@/lib/wishlist'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ShoppingCart, User, LogOut, LayoutDashboard, Package, Minus, Plus, X, Home, ShoppingBag, Info, Search, Menu, Heart, BookOpen, Palette, FileText, Truck, ChevronDown, Mail } from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'
import { useSiteSettings } from '@/components/site-settings-provider'
import { ThemeToggle } from '@/components/theme-toggle'
import { cn } from '@/lib/utils'

type HeaderCategory = { id: string; nameAr: string }

// كاش على مستوى الموديول: التصنيفات بتتجاب مرة واحدة بس مهما اتنقل المستخدم بين الصفحات
let categoriesCache: HeaderCategory[] | null = null

const iconBtn =
  'inline-flex h-10 w-10 items-center justify-center rounded-md text-foreground/85 transition-colors hover:text-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

export function Header() {
  const [isMounted, setIsMounted] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [wishlistOpen, setWishlistOpen] = useState(false)
  const [removingId, setRemovingId] = useState<string | null>(null)
  const [categories, setCategories] = useState<HeaderCategory[]>(categoriesCache ?? [])
  const pathname = usePathname()
  const router = useRouter()
  const { user, isAuthenticated, signOut, isAdmin } = useAuthStore()
  const settings = useSiteSettings()
  const { items, isOpen, toggleCart, closeCart, removeItem, updateQuantity, getTotal, getItemCount } = useCartStore()

  const { items: wishlistItems, loading: wishlistLoading, refetch: refetchWishlist, removeFromWishlist } = useWishlistItems()

  useEffect(() => { setIsMounted(true) }, [])

  // تصنيفات قائمة "اللوحات" — نفس منطق الصفحة الرئيسية (تصنيفات المنتجات الموجودة فعلاً)
  useEffect(() => {
    if (categoriesCache) return
    let cancelled = false
    ;(async () => {
      try {
        const { data, error } = await supabase.from('products').select('category, category_ar')
        if (error || !data) return
        const seen = new Set<string>()
        const cats: HeaderCategory[] = []
        data.forEach((p: { category: string | null; category_ar: string | null }) => {
          const id = (p.category || '').trim()
          const name = (p.category_ar || p.category || '').trim()
          if (id && !seen.has(id)) { seen.add(id); cats.push({ id, nameAr: name }) }
        })
        categoriesCache = cats
        if (!cancelled) setCategories(cats)
      } catch {
        /* القائمة هتفضل بدون تصنيفات، مفيش تأثير على باقي الهيدر */
      }
    })()
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    if (wishlistOpen) refetchWishlist()
  }, [wishlistOpen, refetchWishlist])

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP' }).format(price)
  }

  // روابط الموبايل: نفس الروابط الأصلية + تواصل معنا (الصفحة موجودة)
  const navLinks = [
    { href: '/',             label: 'الرئيسية',          icon: Home },
    { href: '/shop',         label: 'المتجر',            icon: ShoppingBag },
    { href: '/custom-order', label: 'اطلب لوحتك الخاصة', icon: Palette },
    { href: '/track-order',  label: 'ابحث وتتبع طلبك',   icon: Truck },
    { href: '/blog',         label: 'المجلة الفنية',      icon: BookOpen },
    { href: '/about',        label: 'من نحن',            icon: Info },
    { href: '/contact-us',   label: 'تواصل معنا',        icon: Mail },
  ]

  // باقي روابط الديسكتوب بعد "الرئيسية" و"اللوحات" (قائمة منسدلة)
  const desktopLinks = [
    { href: '/custom-order', label: 'اطلب لوحتك الخاصة' },
    { href: '/blog',         label: 'المجلة الفنية' },
    { href: '/about',        label: 'من نحن' },
    { href: '/contact-us',   label: 'تواصل معنا' },
  ]

  const isShopActive = pathname === '/shop' || pathname.startsWith('/shop/')

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/shop?q=${encodeURIComponent(searchQuery.trim())}`)
      setSearchOpen(false)
    }
  }

  const handleWishlistClick = () => {
    if (!isAuthenticated) {
      router.push('/signin')
      return
    }
    setWishlistOpen(true)
  }

  // ✅ بيستخدم removeFromWishlist من useWishlistItems (بيتعامل مع Supabase مباشرة)
  const handleRemoveFromWishlist = async (id: string) => {
    try {
      setRemovingId(id)
      await removeFromWishlist(id)
    } catch (err) {
      console.error(err)
    } finally {
      setRemovingId(null)
    }
  }

  const linkClass = (active: boolean) =>
    cn(
      'relative rounded-sm px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      'after:absolute after:inset-x-3 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-highlight after:transition-opacity',
      active ? 'text-highlight after:opacity-100' : 'text-foreground/85 hover:text-highlight after:opacity-0',
    )

  if (!isMounted) {
    return <header dir="rtl" className="sticky top-0 z-50 h-16 w-full border-b border-border bg-header" aria-hidden />
  }

  const cartCount = getItemCount()

  return (
    <header
      dir="rtl"
      className="sticky top-0 z-50 w-full border-b border-border bg-header/95 backdrop-blur supports-[backdrop-filter]:bg-header/85"
    >
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-2 px-3 sm:px-6 lg:px-8">

        {/* ── الأيقونات (يمين الصفحة كما في التصميم) ── */}
        <div className="flex flex-shrink-0 items-center gap-0.5">
          <button
            type="button"
            className={cn(iconBtn, 'lg:hidden')}
            onClick={() => setMobileMenuOpen(true)}
            aria-label="القائمة"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button type="button" className={cn(iconBtn, 'relative')} onClick={toggleCart} aria-label="سلة التسوق">
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <span className="absolute left-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-brand-foreground">
                {cartCount}
              </span>
            )}
          </button>

          {isAuthenticated ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className={iconBtn} aria-label="حسابي">
                  <User className="h-5 w-5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem asChild>
                  <Link href="/profile"><Package className="ml-2 h-4 w-4" /> طلباتي</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/custom-order"><Palette className="ml-2 h-4 w-4" /> اطلب لوحتك الخاصة</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/my-custom-orders"><FileText className="ml-2 h-4 w-4" /> طلبات لوحاتي الخاصة</Link>
                </DropdownMenuItem>
                {isAdmin() && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin"><LayoutDashboard className="ml-2 h-4 w-4" /> لوحة التحكم</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut} className="text-destructive">
                  <LogOut className="ml-2 h-4 w-4" /> خروج
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link href="/signin" className={iconBtn} aria-label="تسجيل الدخول">
              <User className="h-5 w-5" />
            </Link>
          )}

          <button
            type="button"
            className={cn(iconBtn, 'relative hidden sm:inline-flex')}
            onClick={handleWishlistClick}
            aria-label="المفضلة"
          >
            <Heart className="h-5 w-5" />
            {wishlistItems.length > 0 && (
              <span className="absolute left-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-brand-foreground">
                {wishlistItems.length}
              </span>
            )}
          </button>

          <button
            type="button"
            className={iconBtn}
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="بحث"
            aria-expanded={searchOpen}
          >
            {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>

          <ThemeToggle className="hidden sm:inline-flex" />
        </div>

        {/* ── روابط التنقل (ديسكتوب) ── */}
        <nav className="hidden flex-1 items-center justify-center gap-1 lg:flex" aria-label="التنقل الرئيسي">
          <Link href="/" className={linkClass(pathname === '/')} aria-current={pathname === '/' ? 'page' : undefined}>
            الرئيسية
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger className={cn(linkClass(isShopActive), 'inline-flex items-center gap-1')}>
              اللوحات
              <ChevronDown className="h-3.5 w-3.5" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="center" className="min-w-48">
              <DropdownMenuItem asChild>
                <Link href="/shop"><ShoppingBag className="ml-2 h-4 w-4" /> كل اللوحات</Link>
              </DropdownMenuItem>
              {categories.length > 0 && <DropdownMenuSeparator />}
              {categories.map((c) => (
                <DropdownMenuItem key={c.id} asChild>
                  <Link href={`/shop?category=${encodeURIComponent(c.id)}`}>{c.nameAr}</Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {desktopLinks.map(({ href, label }) => (
            <Link key={href} href={href} className={linkClass(pathname === href)} aria-current={pathname === href ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex-1 lg:hidden" />

        {/* ── الشعار (يسار الصفحة كما في التصميم) ── */}
        <Link href="/" className="flex min-w-0 flex-shrink-0 items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Image
            src={settings.logoUrl}
            alt=""
            width={40}
            height={40}
            className="h-9 w-9 flex-shrink-0 object-contain sm:h-10 sm:w-10"
          />
          <span className="max-w-[9rem] truncate text-lg font-extrabold leading-none text-foreground sm:max-w-none sm:text-xl">
            {settings.siteName}
          </span>
        </Link>
      </div>

      {/* ── شريط البحث المنسدل ── */}
      {searchOpen && (
        <div className="border-t border-border bg-header">
          <form onSubmit={handleSearchSubmit} className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن لوحة، فنان، تصنيف..."
                aria-label="ابحث عن لوحة"
                className="h-10 rounded-lg border-border bg-card pr-10 text-right"
              />
            </div>
            <Button type="submit" className="h-10 rounded-lg bg-brand px-5 text-brand-foreground hover:bg-brand/90">
              بحث
            </Button>
          </form>
        </div>
      )}

      {/* ── قائمة الموبايل Sheet ── */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="right" className="w-72 overflow-y-auto p-6">
          <SheetHeader className="mb-6">
            <SheetTitle>القائمة</SheetTitle>
          </SheetHeader>

          <form onSubmit={(e) => { handleSearchSubmit(e); setMobileMenuOpen(false) }} className="mb-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث..."
                  aria-label="ابحث"
                  className="h-10 pr-9 text-right"
                />
              </div>
              <Button type="submit" size="icon" className="h-10 w-10 bg-brand text-brand-foreground hover:bg-brand/90" aria-label="بحث">
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </form>

          <nav className="flex flex-col gap-1">
            {navLinks.map(({ href, label, icon: Icon }) => {
              const isActive = pathname === href
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition-colors',
                    isActive ? 'bg-muted text-highlight' : 'text-foreground hover:bg-muted',
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              )
            })}

            <button
              onClick={() => { setMobileMenuOpen(false); handleWishlistClick() }}
              className="flex items-center justify-between gap-3 rounded-lg px-4 py-3 text-sm font-medium text-foreground hover:bg-muted"
            >
              <span className="flex items-center gap-3">
                <Heart className="h-4 w-4" /> المفضلة
              </span>
              {wishlistItems.length > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-brand-foreground">
                  {wishlistItems.length}
                </span>
              )}
            </button>

            <ThemeToggle withLabel className="rounded-lg text-foreground hover:bg-muted" />

            {isAuthenticated && (
              <>
                <Link href="/profile" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-foreground hover:bg-muted">
                  <Package className="h-4 w-4" /> طلباتي
                </Link>
                <Link href="/my-custom-orders" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-foreground hover:bg-muted">
                  <FileText className="h-4 w-4" /> طلبات لوحاتي الخاصة
                </Link>
                {isAdmin() && (
                  <Link href="/admin" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-foreground hover:bg-muted">
                    <LayoutDashboard className="h-4 w-4" /> لوحة التحكم
                  </Link>
                )}
                <button
                  onClick={() => { setMobileMenuOpen(false); signOut() }}
                  className="flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-destructive hover:bg-muted"
                >
                  <LogOut className="h-4 w-4" /> خروج
                </button>
              </>
            )}
          </nav>
        </SheetContent>
      </Sheet>

      {/* ── سلة التسوق Sheet ── */}
      <Sheet open={isOpen} onOpenChange={toggleCart}>
        <SheetContent side="right" className="w-full sm:max-w-md p-6">
          <SheetHeader className="mb-2">
            <SheetTitle className="text-2xl">سلة التسوق</SheetTitle>
          </SheetHeader>
          <span className="text-sm text-muted-foreground mb-4 block">
            لديك {getItemCount()} منتج{getItemCount() !== 1 && 'ات'} في سلتك
          </span>

          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[60vh] text-muted-foreground">
              <ShoppingCart className="h-16 w-16 mb-4 opacity-20" />
              <p>السلة فارغة</p>
            </div>
          ) : (
            <div className="flex flex-col h-[85vh]">
              <ScrollArea className="flex-1 -mx-2 px-2">
                <div className="space-y-4">
                  {items.map((item) => (
                    <div key={item.product.id} className="flex items-center gap-4 p-3 bg-muted rounded-2xl border border-border">
                      <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-border">
                        <Image src={item.product.image} alt={item.product.titleAr} fill className="object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-sm truncate">{item.product.titleAr}</h4>
                        <p className="font-semibold text-xs text-highlight">
                          {formatPrice(item.product.price)}
                        </p>
                        <div className="flex items-center gap-3 mt-2">
                          <Button variant="outline" size="icon" className="h-7 w-7 rounded-full"
                            onClick={() => updateQuantity(item.product.id, item.quantity - 1)}>
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="font-bold text-sm">{item.quantity}</span>
                          <Button variant="outline" size="icon" className="h-7 w-7 rounded-full"
                            onClick={() => updateQuantity(item.product.id, item.quantity + 1)}>
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      <button onClick={() => removeItem(item.product.id)} className="text-muted-foreground hover:text-destructive">
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  ))}
                </div>
              </ScrollArea>
              <div className="border-t pt-6 mt-4">
                <div className="flex justify-between text-lg font-bold mb-6">
                  <span>الإجمالي</span>
                  <span className="text-highlight">{formatPrice(getTotal())}</span>
                </div>
                <Button asChild className="w-full h-12 rounded-2xl text-lg bg-brand text-brand-foreground hover:bg-brand/90" onClick={closeCart}>
                  <Link href="/checkout">إتمام الشراء</Link>
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* ── المفضلة Sheet ── */}
      <Sheet open={wishlistOpen} onOpenChange={setWishlistOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md p-6">
          <SheetHeader className="mb-2">
            <SheetTitle className="text-2xl">المفضلة</SheetTitle>
          </SheetHeader>
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-muted-foreground">
              لديك {wishlistItems.length} منتج{wishlistItems.length !== 1 && 'ات'} في مفضلتك
            </span>
            {wishlistItems.length > 0 && (
              <Link
                href="/wishlist"
                onClick={() => setWishlistOpen(false)}
                className="text-sm font-medium text-highlight hover:underline"
              >
                عرض الكل
              </Link>
            )}
          </div>

          {wishlistLoading ? (
            <div className="flex items-center justify-center h-[60vh] text-muted-foreground">
              <p>جاري التحميل...</p>
            </div>
          ) : wishlistItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[60vh] text-muted-foreground">
              <Heart className="h-16 w-16 mb-4 opacity-20" />
              <p>لا توجد منتجات في المفضلة</p>
            </div>
          ) : (
            <ScrollArea className="flex-1 -mx-2 px-2 h-[85vh]">
              <div className="space-y-3">
                {wishlistItems.map((item) => (
                  <div
                    key={item.wishlistId}
                    className="flex items-center gap-3 p-3 bg-muted rounded-2xl border border-border"
                  >
                    <Link
                      href={`/shop/${item.id}`}
                      onClick={() => setWishlistOpen(false)}
                      className="relative w-16 h-16 rounded-xl overflow-hidden border border-border flex-shrink-0"
                    >
                      {item.image && (
                        <Image src={item.image} alt={item.titleAr || ''} fill className="object-cover" />
                      )}
                    </Link>
                    <Link
                      href={`/shop/${item.id}`}
                      onClick={() => setWishlistOpen(false)}
                      className="flex-1 min-w-0"
                    >
                      <h4 className="font-bold text-sm truncate">{item.titleAr}</h4>
                      {item.artistAr && (
                        <p className="text-xs text-muted-foreground truncate">{item.artistAr}</p>
                      )}
                      {item.price != null && (
                        <p className="font-semibold text-xs mt-1 text-highlight">
                          {formatPrice(item.price)}
                        </p>
                      )}
                    </Link>
                    <button
                      onClick={async (e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        await handleRemoveFromWishlist(item.id)
                      }}
                      disabled={removingId === item.id}
                      className="flex-shrink-0 text-muted-foreground hover:text-destructive transition-colors disabled:opacity-40"
                      aria-label="حذف من المفضلة"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </SheetContent>
      </Sheet>

    </header>
  )
}
