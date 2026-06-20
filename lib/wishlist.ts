'use client'

// lib/wishlist.ts
// ================================================================
// Hook لإدارة المفضلة مع Supabase
// الاستخدام: const { isWishlisted, toggleWishlist, count } = useWishlist(productId, { name, image })
// ================================================================

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/lib/store'
import { toast } from 'sonner'

// ── Hook للمنتج المفرد ──────────────────────────────────────────
// ✅ بقى يقبل بيانات المنتج (الاسم والصورة) عشان تتحفظ في wishlists مباشرة
export function useWishlist(
  productId: string,
  productInfo?: { name?: string; image?: string }
) {
  const { user, isAuthenticated } = useAuthStore()
  const [isWishlisted, setIsWishlisted] = useState(false)
  const [loading, setLoading] = useState(false)

  // تحقق هل المنتج في المفضلة عند تحميل الصفحة
  useEffect(() => {
    if (!isAuthenticated || !user || !productId) return

    const check = async () => {
      const { data } = await supabase
        .from('wishlists')
        .select('id')
        .eq('user_id', user.id)
        .eq('product_id', productId)
        .maybeSingle()

      setIsWishlisted(!!data)
    }

    check()
  }, [isAuthenticated, user, productId])

  const toggleWishlist = useCallback(async (e?: React.MouseEvent) => {
    e?.preventDefault()
    e?.stopPropagation()

    if (!isAuthenticated || !user) {
      toast.error('يجب تسجيل الدخول لإضافة المنتج للمفضلة')
      return
    }

    setLoading(true)

    if (isWishlisted) {
      // حذف من المفضلة
      const { error } = await supabase
        .from('wishlists')
        .delete()
        .eq('user_id', user.id)
        .eq('product_id', productId)

      if (error) {
        toast.error('حدث خطأ، حاول مرة أخرى')
      } else {
        setIsWishlisted(false)
        toast.success('تمت إزالة اللوحة من المفضلة')
      }
    } else {
      // ✅ إضافة للمفضلة — مع الإيميل واسم وصورة المنتج
      const { error } = await supabase
        .from('wishlists')
        .insert({
          user_id: user.id,
          product_id: productId,
          user_email: user.email,
          product_name: productInfo?.name ?? null,
          product_image: productInfo?.image ?? null,
        })

      if (error) {
        toast.error('حدث خطأ، حاول مرة أخرى')
      } else {
        setIsWishlisted(true)
        toast.success('تمت إضافة اللوحة للمفضلة ❤️')
      }
    }

    setLoading(false)
  }, [isAuthenticated, user, productId, isWishlisted, productInfo?.name, productInfo?.image])

  return { isWishlisted, toggleWishlist, loading }
}

// ── Hook لجلب كل المفضلة (لصفحة المفضلة أو زرار الهيدر) ──────────
export function useWishlistItems() {
  const { user, isAuthenticated } = useAuthStore()
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated || !user) { setLoading(false); setItems([]); return }

    setLoading(true)
    const { data, error } = await supabase
      .from('wishlists')
      .select(`
        id,
        user_id,
        product_id,
        user_email,
        product_name,
        product_image,
        created_at,
        products (
          id, title_ar, image, price, old_price, discount_percentage,
          artist_ar, category_ar, stock, featured, frame_color, year, medium_ar, size_ar
        )
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (!error && data) {
      setItems(data.map(w => ({
        wishlistId: w.id,
        // لو المنتج لسه موجود في جدول products، استخدم بياناته الحية (أدق)
        // ولو مش موجود (تم حذفه)، استخدم النسخة المحفوظة وقت الإضافة
        ...(w.products as any),
        id: (w.products as any)?.id ?? w.product_id,
        titleAr: (w.products as any)?.title_ar ?? w.product_name,
        artistAr: (w.products as any)?.artist_ar,
        image: (w.products as any)?.image ?? w.product_image,
        price: (w.products as any)?.price,
      })))
    }

    setLoading(false)
  }, [isAuthenticated, user])

  useEffect(() => { fetchWishlist() }, [fetchWishlist])

  // ✅ جديد: حذف منتج من المفضلة (يُستخدم في زرار X بقائمة الهيدر)
  const removeFromWishlist = useCallback(async (productId: string) => {
    if (!user) return
    const { error } = await supabase
      .from('wishlists')
      .delete()
      .eq('user_id', user.id)
      .eq('product_id', productId)

    if (error) {
      toast.error('حدث خطأ أثناء الحذف، حاول مرة أخرى')
      return
    }

    toast.success('تمت إزالة اللوحة من المفضلة')
    // حدّث القائمة محليًا فورًا من غير ما تنتظر إعادة الجلب
    setItems(prev => prev.filter(item => item.id !== productId))
  }, [user])

  return { items, loading, refetch: fetchWishlist, removeFromWishlist }
}