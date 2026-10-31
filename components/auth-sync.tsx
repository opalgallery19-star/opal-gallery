'use client'

import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/lib/store'

export function AuthSync() {
  const { syncWithSupabase } = useAuthStore()

  useEffect(() => {
    // ✅ تحقق من session موجود عند أول تحميل (مهم بعد Google redirect)
    syncWithSupabase()

    // ✅ مهم جداً: الكولباك هنا لازم يكون مش async ومايعملش await لأي
    // طلب Supabase جواه — ده بيعمل deadlock على قفل الـ auth وبيخلي كل
    // الطلبات التانية (المنتجات/البانرات) تفضل معلّقة. بنأجّل الشغل
    // بـ setTimeout(0) عشان يتنفذ بعد ما الكولباك يخلص.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.user) {
          setTimeout(() => { syncWithSupabase() }, 0)
        }
        if (event === 'SIGNED_OUT') {
          useAuthStore.setState({ user: null, isAuthenticated: false })
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [syncWithSupabase])

  return null
}
