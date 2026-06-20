// lib/supabase.ts
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    // ✅ يحفظ الـ session في localStorage بشكل صريح
    persistSession: true,
    // ✅ يجدد الـ token تلقائياً قبل ما ينتهي، عشان المستخدم ما يفضلش يطلع منه
    autoRefreshToken: true,
    // ✅ يكتشف الـ session بعد ما المستخدم يرجع من صفحة تسجيل الدخول بجوجل
    detectSessionInUrl: true,
    // ✅ يحدد فين يحفظ الـ session — مهم جداً يكون متوفر (موجود) في كل صفحات الموقع
    storage: typeof window !== 'undefined' ? window.localStorage : undefined,
  },
})
