'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import { useAuthStore, useCartStore } from '@/lib/store'
import { useWishlistItems } from '@/lib/wishlist'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ShoppingCart, User, LogOut, LayoutDashboard, Package, Minus, Plus, X, Home, ShoppingBag, Info, Search, Globe, Menu, Heart } from 'lucide-react'
import { ScrollArea } from '@/components/ui/scroll-area'

export function Header() {
  const [isMounted, setIsMounted] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [wishlistOpen, setWishlistOpen] = useState(false) // ✅ جديد
  const pathname = usePathname()
  const router = useRouter()
  const { user, isAuthenticated, signOut, isAdmin } = useAuthStore()
  const { items, isOpen, toggleCart, closeCart, removeItem, updateQuantity, getTotal, getItemCount } = useCartStore()

  // ✅ جديد: بيانات المفضلة من Supabase
  const { items: wishlistItems, loading: wishlistLoading, refetch: refetchWishlist, removeFromWishlist } = useWishlistItems()

  useEffect(() => { setIsMounted(true) }, [])

  // ✅ جديد: حدّث المفضلة كل مرة يتم فتح القائمة (عشان تكون أحدث بيانات)
  useEffect(() => {
    if (wishlistOpen) refetchWishlist()
  }, [wishlistOpen, refetchWishlist])

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('ar-EG', { style: 'currency', currency: 'EGP' }).format(price)
  }

  const navLinks = [
    { href: '/',      label: 'الرئيسية', icon: Home },
    { href: '/shop',  label: 'المتجر',   icon: ShoppingBag },
    { href: '/about', label: 'من نحن',   icon: Info },
  ]

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/shop?q=${encodeURIComponent(searchQuery.trim())}`)
    }
  }

  // ✅ جديد: فتح المفضلة (يتحقق من تسجيل الدخول أولاً)
  const handleWishlistClick = () => {
    if (!isAuthenticated) {
      router.push('/signin')
      return
    }
    setWishlistOpen(true)
  }

  if (!isMounted) return null

  return (
    <header
      dir="rtl"
      className="sticky top-0 z-50 w-full"
      style={{
        background: 'linear-gradient(180deg, #0D1F3C 0%, #0A1729 100%)',
        borderBottom: '1px solid rgba(201,168,76,0.35)',
        boxShadow: '0 2px 20px rgba(10,23,41,0.25)',
      }}
    >
      {/* ── شريط علوي رفيع ── */}
      <div style={{ height: 3, background: 'linear-gradient(90deg, #0A1729, #C9A84C, #E8C96A, #C9A84C, #0A1729)' }} />

      <div className="w-full flex h-20 items-center px-4 sm:px-8 gap-5">

        {/* ── اللوجو (أول عنصر = أقصى اليمين في RTL) ── */}
        <Link href="/" className="flex items-center gap-3 flex-shrink-0">
          <div style={{
            width: 50, height: 50, borderRadius: '50%',
            border: '1.5px solid rgba(201,168,76,0.55)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(201,168,76,0.06)',
            overflow: 'hidden',
          }}>
            <Image src="/logo.png" alt="Opal Gallery" width={32} height={32} />
          </div>
          <div style={{ lineHeight: 1 }}>
            <div style={{ fontFamily: 'serif', fontSize: 19, fontWeight: 700, letterSpacing: 3, color: '#F5F0E0' }}>
              OPAL
            </div>
            <div style={{ fontSize: 9, letterSpacing: 5, color: '#C9A84C' }}>
              G A L L E R Y
            </div>
          </div>
        </Link>

        {/* ── روابط التنقل ── */}
        <nav className="hidden lg:flex items-center gap-1 flex-shrink-0">
          {navLinks.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href
            return (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors"
                style={{
                  color: isActive ? '#E8C96A' : 'rgba(245,240,224,0.85)',
                  background: isActive ? 'rgba(201,168,76,0.12)' : 'transparent',
                  borderRadius: 6,
                }}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            )
          })}
        </nav>

        {/* ── البحث (وسط — بياخد كل المساحة الفاضية) ── */}
        <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 min-w-0">
          <div className="flex items-center gap-2 w-full max-w-lg mx-auto">
            <div className="relative flex-1">
              <Search
                className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none"
                style={{ color: 'rgba(234, 227, 206, 0.45)' }}
              />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن لوحة، فنان، تصنيف..."
                className="pr-10 text-right border-0 rounded-lg"
                style={{
                  background: 'rgba(255,255,255,0.07)',
                  color: '#F5F0E0',
                  height: 42,
                }}
              />
            </div>
            <Button
              type="submit"
              size="icon"
              className="flex-shrink-0 rounded-lg"
              style={{ background: '#C9A84C', color: '#1A1209', border: 'none', width: 42, height: 42 }}
              aria-label="بحث"
            >
              <Search className="h-[18px] w-[18px]" />
            </Button>
          </div>
        </form>

        {/* مساحة فاضية تدفع الأيقونات لآخر الصفحة لما البحث يكون مخفي (موبايل) */}
        <div className="flex-1 md:hidden" />

        {/* ── الأيقونات (آخر عنصر = أقصى الشمال في RTL) ── */}
        <div className="flex items-center gap-1.5 flex-shrink-0">

          {/* مبدّل اللغة — مكانه جاهز، الوظيفة تتفعّل بعدين */}
          <Button
            variant="ghost"
            size="icon"
            className="hidden sm:inline-flex h-11 w-11"
            style={{ color: 'rgba(245,240,224,0.85)' }}
            aria-label="تغيير اللغة"
          >
            <Globe className="h-[22px] w-[22px]" />
          </Button>

          {/* ✅ زرار المفضلة — جديد */}
          <Button
            variant="ghost"
            size="icon"
            className="relative h-11 w-11"
            style={{ color: 'rgba(234, 227, 206, 0.85)' }}
            onClick={handleWishlistClick}
            aria-label="المفضلة"
          >
            <Heart className="h-[22px] w-[22px]" />
            {wishlistItems.length > 0 && (
              <span
                className="absolute top-0.5 left-0.5 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold"
                style={{ background: '#C9A84C', color: '#1A1209' }}
              >
                {wishlistItems.length}
              </span>
            )}
          </Button>

          {/* سلة التسوق */}
          <Button
            variant="ghost"
            size="icon"
            className="relative h-11 w-11"
            style={{ color: 'rgba(234, 227, 206, 0.85)' }}
            onClick={toggleCart}
           
          >
            <ShoppingCart className="h-[22px] w-[22px]" />
            {getItemCount() > 0 && (
              <span
                className="absolute top-0.5 left-0.5 flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold"
                style={{ background: '#C9A84C', color: '#1A1209' }}
              >
                {getItemCount()}
              </span>
            )}
          </Button>

          {/* حساب المستخدم */}
          {isAuthenticated ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-11 w-11" style={{ color: 'rgba(234, 227, 206, 0.85)' }}>
                  <User className="h-[22px] w-[22px]" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem asChild>
                  <Link href="/profile"><Package className="ml-2 h-4 w-4" /> طلباتي</Link>
                </DropdownMenuItem>
                {isAdmin() && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin"><LayoutDashboard className="ml-2 h-4 w-4" /> لوحة التحكم</Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut} className="text-red-600">
                  <LogOut className="ml-2 h-4 w-4" /> خروج
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              asChild
              size="sm"
              className="hidden sm:inline-flex h-10 px-5"
              style={{ background: '#C9A84C', color: '#1A1209', border: 'none', fontWeight: 600 }}
            >
              <Link href="/signin">دخول</Link>
            </Button>
          )}

          {/* قائمة موبايل */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-11 w-11"
            style={{ color: 'rgba(234, 227, 206, 0.85)' }}
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu className="h-[22px] w-[22px]" />
          </Button>
        </div>
      </div>

      {/* ── بحث الموبايل (يظهر تحت الهيدر في الشاشات الصغيرة) ── */}
      <form onSubmit={handleSearchSubmit} className="md:hidden px-4 pb-3 flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none"
            style={{ color: 'rgba(245,240,224,0.45)' }}
          />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث عن لوحة، فنان، تصنيف..."
            className="pr-10 text-right border-0 rounded-lg"
            style={{ background: 'rgba(255,255,255,0.07)', color: '#F5F0E0', height: 42 }}
          />
        </div>
        <Button
          type="submit"
          size="icon"
          className="flex-shrink-0 rounded-lg"
          style={{ background: '#C9A84C', color: '#1A1209', border: 'none', width: 42, height: 42 }}
          aria-label="بحث"
        >
          <Search className="h-[18px] w-[18px]" />
        </Button>
      </form>

      {/* ── قائمة الموبايل Sheet ── */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="right" className="w-72 p-6">
          <SheetHeader className="mb-6">
            <SheetTitle>القائمة</SheetTitle>
          </SheetHeader>
          <nav className="flex flex-col gap-1">
            {navLinks.map(({ href, label, icon: Icon }) => {
              const isActive = pathname === href
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium"
                  style={{
                    color: isActive ? '#A07830' : '#0D1F3C',
                    background: isActive ? '#FFF8E7' : 'transparent',
                  }}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              )
            })}
            {!isAuthenticated && (
              <Link
                href="/signin"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-4 flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-semibold"
                style={{ background: '#C9A84C', color: '#1A1209' }}
              >
                دخول
              </Link>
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
          <span className="text-sm text-gray-500 mb-4 block">
            لديك {getItemCount()} منتج{getItemCount() !== 1 && 'ات'} في سلتك
          </span>

          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[60vh] text-gray-400">
              <ShoppingCart className="h-16 w-16 mb-4 opacity-20" />
              <p>السلة فارغة</p>
            </div>
          ) : (
            <div className="flex flex-col h-[85vh]">
              <ScrollArea className="flex-1 -mx-2 px-2">
                <div className="space-y-4">
                  {items.map((item) => (
                    <div key={item.product.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-2xl border border-gray-100">
                      <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-gray-200">
                        <Image src={item.product.image} alt={item.product.titleAr} fill className="object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-sm truncate">{item.product.titleAr}</h4>
                        <p className="font-semibold text-xs" style={{ color: '#C9A84C' }}>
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
                      <button onClick={() => removeItem(item.product.id)} className="text-gray-400 hover:text-red-500">
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  ))}
                </div>
              </ScrollArea>
              <div className="border-t pt-6 mt-4">
                <div className="flex justify-between text-lg font-bold mb-6">
                  <span>الإجمالي</span>
                  <span style={{ color: '#A07830' }}>{formatPrice(getTotal())}</span>
                </div>
                <Button asChild className="w-full h-12 rounded-2xl text-lg" onClick={closeCart}
                  style={{ background: '#C9A84C', color: '#1A1209' }}>
                  <Link href="/checkout">إتمام الشراء</Link>
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* ── المفضلة Sheet — ✅ جديد ── */}
      <Sheet open={wishlistOpen} onOpenChange={setWishlistOpen}>
        <SheetContent side="right" className="w-full sm:max-w-md p-6">
          <SheetHeader className="mb-2">
            <SheetTitle className="text-2xl">المفضلة</SheetTitle>
          </SheetHeader>
          <span className="text-sm text-gray-500 mb-4 block">
            لديك {wishlistItems.length} منتج{wishlistItems.length !== 1 && 'ات'} في مفضلتك
          </span>

          {wishlistLoading ? (
            <div className="flex items-center justify-center h-[60vh] text-gray-400">
              <p>جاري التحميل...</p>
            </div>
          ) : wishlistItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[60vh] text-gray-400">
              <Heart className="h-16 w-16 mb-4 opacity-20" />
              <p>لا توجد منتجات في المفضلة</p>
            </div>
          ) : (
            <ScrollArea className="flex-1 -mx-2 px-2 h-[85vh]">
              <div className="space-y-3">
                {wishlistItems.map((item) => (
                  <div
                    key={item.wishlistId}
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-2xl border border-gray-100"
                  >
                    <Link
                      href={`/shop/${item.id}`}
                      onClick={() => setWishlistOpen(false)}
                      className="relative w-16 h-16 rounded-xl overflow-hidden border border-gray-200 flex-shrink-0"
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
                        <p className="text-xs text-gray-400 truncate">{item.artistAr}</p>
                      )}
                      {item.price != null && (
                        <p className="font-semibold text-xs mt-1" style={{ color: '#C9A84C' }}>
                          {formatPrice(item.price)}
                        </p>
                      )}
                    </Link>
                    {/* ✅ زرار حذف من المفضلة */}
                    <button
                      onClick={async (e) => {
                        e.preventDefault()
                        e.stopPropagation()
                        await removeFromWishlist(item.id)
                      }}
                      className="flex-shrink-0 text-gray-400 hover:text-red-500 transition-colors"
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