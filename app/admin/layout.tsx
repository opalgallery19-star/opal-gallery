'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/lib/store'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Settings,
  LogOut,
  ChevronUp,
  Palette,
  Store,
  User,
  Tag,
  BarChart3,
  Truck, 
  Star,
  Brush,
  Percent,
  ImageIcon,
  LayoutGrid,
} from 'lucide-react'
import { toast } from 'sonner'
import { OrderNotificationsBell } from '@/components/order-notifications-bell'

const adminMenuItems = [
  {
    title: 'الرئيسية',
    href: '/admin',
    icon: LayoutDashboard,
  },
  {
    title: 'إدارة المنتجات',
    href: '/admin/products',
    icon: Package,
  },
  {
    title: 'إدارة الطلبات',
    href: '/admin/orders',
    icon: ShoppingCart,
  },
  // ✅ عنصر جديد: طلبات اللوحات الخاصة
  {
    title: 'طلبات اللوحات الخاصة',
    href: '/admin/custom-orders',
    icon: Brush,
  },

  { href: '/admin/banners', title: 'بانر الصفحة الرئيسية', icon: ImageIcon },
  { href: '/admin/cards', title: 'تنسيق الكروت', icon: LayoutGrid },
  { href: '/admin/offers', title: 'عروض وبانر الرئيسية', icon: Percent },
  { href: '/admin/promo-codes', title: 'كوبونات الخصم', icon: Tag },
  { href: '/admin/shipping', title: 'أسعار الشحن', icon: Truck },
  { href: '/admin/analytics', title: 'الإحصائيات', icon: BarChart3 },
  { href: '/admin/reviews', title: 'التقييمات', icon: Star },

]

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  // ✅ التعديل الأساسي: نجيب isHydrated بدل isLoading للتحقق من الدخول والصلاحية
  const { user, isAuthenticated, isAdmin, signOut, isHydrated } = useAuthStore()

  // ✅ التعديل الأساسي: نستنى isHydrated=true قبل اتخاذ أي قرار تحويل
  // ده اللي بيمنع تحويلك لـ /signin أو / بشكل خاطئ بعد كل refresh لصفحات الأدمن
  useEffect(() => {
    if (!isHydrated) return // لسه بنتحقق من Supabase، متاخدش قرار لسه

    if (!isAuthenticated) {
      toast.error('يجب تسجيل الدخول للوصول لهذه الصفحة')
      router.push('/signin')
      return
    }

    if (!isAdmin()) {
      toast.error('عذراً، هذه الصفحة مخصصة للإدارة فقط')
      router.push('/')
      return
    }
  }, [isHydrated, isAuthenticated, isAdmin, router])

  const handleSignOut = () => {
    signOut()
    router.push('/')
  }

  // ✅ التعديل الأساسي: شاشة التحميل تظهر طول ما isHydrated لسه false
  if (!isHydrated) {
    return (
      <div className="min-h-screen flex">
        <div className="hidden md:block w-64 bg-sidebar p-4 space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </div>
        <div className="flex-1 p-4 md:p-8 min-w-0">
          <Skeleton className="h-8 w-48 mb-8" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    )
  }

  // ✅ بعد ما isHydrated بقت true، لو طلع المستخدم مش مسجل دخول أو مش أدمن
  // (لحظة الـ redirect اللي حصل في الـ useEffect فوق)، منعرضش حاجة
  if (!isAuthenticated || !isAdmin()) {
    return null
  }

  return (
    <SidebarProvider defaultOpen>
      <div className="min-h-screen flex w-full">
        <Sidebar side="right" collapsible="icon">
          <SidebarHeader className="border-b border-sidebar-border">
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg" asChild>
                  <Link href="/admin">
                    <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                      <Palette className="size-4" />
                    </div>
                    <div className="flex flex-col gap-0.5 leading-none">
                      <span className="font-bold text-gradient-gold font-serif">opal gallery</span>
                      <span className="text-xs text-sidebar-foreground/70">لوحة التحكم</span>
                    </div>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>

          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>القائمة الرئيسية</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {adminMenuItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton asChild isActive={pathname === item.href}>
                        <Link href={item.href}>
                          <item.icon className="size-4" />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel>روابط سريعة</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton asChild>
                      <Link href="/" target="_blank">
                        <Store className="size-4" />
                        <span>عرض المتجر</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="border-t border-sidebar-border">
            <SidebarMenu>
              <SidebarMenuItem>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuButton size="lg">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-primary text-primary-foreground">
                          {user?.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col gap-0.5 leading-none text-right">
                        <span className="font-medium">{user?.name}</span>
                        <span className="text-xs text-sidebar-foreground/70">مدير</span>
                      </div>
                      <ChevronUp className="mr-auto size-4" />
                    </SidebarMenuButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-56">
                    <DropdownMenuItem asChild>
                      <Link href="/profile">
                        <User className="ml-2 h-4 w-4" />
                        الملف الشخصي
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                      <LogOut className="ml-2 h-4 w-4" />
                      تسجيل الخروج
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>

        <main className="flex-1 min-w-0 flex flex-col min-h-screen bg-background overflow-x-hidden">
          <header className="sticky top-0 z-40 flex h-14 items-center gap-2 sm:gap-4 border-b bg-background/95 px-3 sm:px-6 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <SidebarTrigger className="-mr-2" />
            <div className="flex-1" />
            <OrderNotificationsBell />
          </header>
          <div className="flex-1 min-w-0 p-3 sm:p-6">
            {children}
          </div>
        </main>
      </div>
    </SidebarProvider>
  )
}
