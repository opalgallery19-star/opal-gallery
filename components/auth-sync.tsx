'use client'

import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/lib/store'

const ADMIN_EMAIL = 'zeyadekramy4@gmail.com'

export function AuthSync() {
  const { syncWithSupabase } = useAuthStore()

  useEffect(() => {
    // ✅ تحقق من session موجود عند أول تحميل (مهم بعد Google redirect)
    syncWithSupabase()

    // ✅ استمع لأي تغيير في الـ session تلقائياً
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session?.user) {
          await syncWithSupabase()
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