'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuthStore } from '@/lib/store'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Loader2, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import Image from 'next/image'
import { supabase } from '@/lib/supabase'
import { DEVELOPER_EMAIL } from '@/lib/dev-config'

// ================================================================
// ✅ حماية بسيطة ضد Open Redirect: نقبل بس مسارات داخلية نسبية
// (تبدأ بـ / وحيدة، مش // ومش رابط خارجي كامل زي //evil.com أو
// https://evil.com) قبل ما نستخدم قيمة ?redirect= في أي توجيه.
// ================================================================
function getSafeRedirect(value: string | null): string | null {
  if (!value) return null
  if (!value.startsWith('/') || value.startsWith('//')) return null
  return value
}

function SignInForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { signIn, isLoading } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  // ✅ لو جاي من صفحة تانية طلبت تسجيل دخول (زي /custom-order)، هنرجعله
  // لنفس الصفحة دي بعد نجاح الدخول بدل ما نوديه على الصفحة الرئيسية دايمًا
  const redirectTarget = getSafeRedirect(searchParams.get('redirect'))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) { toast.error('يرجى ملء جميع الحقول'); return }
    const result = await signIn(email, password)
    if (result.success) {
      toast.success('تم تسجيل الدخول بنجاح')
      // ✅ لو الإيميل بتاع المطور بالظبط، وديه على طول لصفحة /dev
      // بدل أي حاجة تانية (أولوية عن أي redirect)
      if (email.trim().toLowerCase() === DEVELOPER_EMAIL.toLowerCase()) {
        router.push('/dev')
      } else {
        router.push(redirectTarget || '/')
      }
    } else {
      toast.error(result.error || 'حدث خطأ في تسجيل الدخول')
    }
  }

  // ✅ تسجيل الدخول بجوجل
  const handleGoogleSignIn = async () => {
    setGoogleLoading(true)
    // بنمرر وجهة الرجوع كـ query param على /auth/callback نفسه، عشان
    // الـ route ده يقدر يوديك لنفس الصفحة اللي طلبت الدخول منها
    const callbackUrl = new URL(`${window.location.origin}/auth/callback`)
    if (redirectTarget) callbackUrl.searchParams.set('redirect', redirectTarget)

    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: callbackUrl.toString(),
      },
    })
    if (error) {
      toast.error('فشل تسجيل الدخول بجوجل')
      setGoogleLoading(false)
    }
    // لو نجح، جوجل هيعمل redirect تلقائياً — مش محتاج تعمل حاجة
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#F8F4EA',
      padding: '2rem 1.25rem',
      position: 'relative',
    }}>
      <Link href="/" style={{ position: 'absolute', top: '1.5rem', right: '1.5rem', fontSize: 13, color: '#A07830', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 4 }}>
        ← العودة للمتجر
      </Link>

      <div style={{ width: '100%', maxWidth: 420 }}>

        {/* لوجو بسيط فوق الفورم بدل اللوحة اللي كانت على اليمين */}
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <Image src="/logo.png" alt="Opal Gallery" width={130} height={60} style={{ margin: '0 auto' }} />
        </div>

        <div style={{ marginBottom: '2rem', textAlign: 'right' }}>
          <h1 style={{ fontFamily: 'serif', fontSize: '1.8rem', fontWeight: 700, color: '#0A1729', marginBottom: 8 }}>أهلاً بعودتك</h1>
          <p style={{ fontSize: 14, color: '#888', lineHeight: 1.6 }}>سجّل الدخول للوصول إلى مجموعتك المفضلة وطلباتك</p>
          <div style={{ width: 40, height: 3, background: 'linear-gradient(90deg, #C9A84C, #a07830)', borderRadius: 2, marginTop: 12 }} />
        </div>

        {/* ✅ زر Google — أول حاجة تظهر */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={googleLoading || isLoading}
          style={{
            width: '100%',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12,
            background: '#F7F4ED',
            border: '1.5px solid #E0D5B0',
            borderRadius: 8,
            padding: '0.8rem 1rem',
            fontSize: 14, fontWeight: 600,
            color: '#0A1729',
            cursor: googleLoading ? 'not-allowed' : 'pointer',
            marginBottom: '1.25rem',
            transition: 'border-color 0.2s, box-shadow 0.2s',
            fontFamily: 'inherit',
            opacity: googleLoading ? 0.7 : 1,
          }}
          onMouseEnter={e => { if (!googleLoading) (e.currentTarget as HTMLButtonElement).style.borderColor = '#C9A84C' }}
          onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = '#E0D5B0' }}
        >
          {googleLoading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            /* أيقونة Google SVG الرسمية */
            <svg width="18" height="18" viewBox="0 0 48 48">
              <path fill="#4285F4" d="M44.5 20H24v8.5h11.8C34.7 33.9 29.8 37 24 37c-7.2 0-13-5.8-13-13s5.8-13 13-13c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 5.1 29.6 3 24 3 12.4 3 3 12.4 3 24s9.4 21 21 21c10.5 0 20-7.7 20-21 0-1.3-.2-2.7-.5-4z"/>
              <path fill="#34A853" d="M6.3 14.7l7 5.1C15 16.1 19.2 13 24 13c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 5.1 29.6 3 24 3c-7.7 0-14.4 4.4-17.7 11.7z"/>
              <path fill="#FBBC05" d="M24 45c5.5 0 10.5-1.9 14.3-5l-6.6-5.4C29.8 36.1 27 37 24 37c-5.7 0-10.6-3.1-11.7-7.5l-7 5.4C8 41.1 15.4 45 24 45z"/>
              <path fill="#EA4335" d="M44.5 20H24v8.5h11.8c-.6 2.8-2.3 5.1-4.7 6.6l6.6 5.4C41.7 37.3 45 31.1 45 24c0-1.3-.2-2.7-.5-4z"/>
            </svg>
          )}
          {googleLoading ? 'جاري التحويل لجوجل...' : 'تسجيل الدخول بـ Google'}
        </button>

        {/* فاصل */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1.25rem' }}>
          <div style={{ flex: 1, height: 1, background: '#E0D5B0' }} />
          <span style={{ fontSize: 12, color: '#bbb' }}>أو بالإيميل وكلمة المرور</span>
          <div style={{ flex: 1, height: 1, background: '#E0D5B0' }} />
        </div>

        {/* الفورم */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Label htmlFor="email" style={{ fontSize: 13, fontWeight: 600, color: '#0A1729', textAlign: 'right' }}>البريد الإلكتروني</Label>
            <Input
              id="email" type="email" placeholder="example@email.com"
              value={email} onChange={e => setEmail(e.target.value)}
              dir="ltr" disabled={isLoading}
              style={{ background: '#F7F4ED', border: '1.5px solid #E0D5B0', borderRadius: 8, padding: '0.75rem 1rem', fontSize: 14, textAlign: 'left', transition: 'border-color 0.2s' }}
              onFocus={e => e.target.style.borderColor = '#C9A84C'}
              onBlur={e => e.target.style.borderColor = '#E0D5B0'}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Label htmlFor="password" style={{ fontSize: 13, fontWeight: 600, color: '#0A1729', textAlign: 'right' }}>كلمة المرور</Label>
            <div style={{ position: 'relative' }}>
              <Input
                id="password" type={showPassword ? 'text' : 'password'}
                placeholder="••••••••" value={password}
                onChange={e => setPassword(e.target.value)}
                dir="ltr" disabled={isLoading}
                style={{ background: '#F7F4ED', border: '1.5px solid #E0D5B0', borderRadius: 8, padding: '0.75rem 1rem', paddingLeft: '3rem', fontSize: 14, width: '100%', transition: 'border-color 0.2s' }}
                onFocus={e => e.target.style.borderColor = '#C9A84C'}
                onBlur={e => e.target.style.borderColor = '#E0D5B0'}
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#aaa', padding: 0 }}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={isLoading}
            style={{
              marginTop: 8,
              background: isLoading ? '#c9a84c99' : 'linear-gradient(135deg, #C9A84C, #a07830)',
              color: '#0A1729', border: 'none', borderRadius: 8,
              padding: '0.875rem', fontSize: 15, fontWeight: 700,
              cursor: isLoading ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              transition: 'opacity 0.2s', fontFamily: 'inherit', letterSpacing: 0.5,
            }}>
            {isLoading ? (<><Loader2 size={18} className="animate-spin" /> جاري تسجيل الدخول...</>) : 'تسجيل الدخول'}
          </button>
        </form>

        {/* فاصل */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '1.5rem 0' }}>
          <div style={{ flex: 1, height: 1, background: '#E0D5B0' }} />
          <span style={{ fontSize: 12, color: '#bbb' }}>أو</span>
          <div style={{ flex: 1, height: 1, background: '#E0D5B0' }} />
        </div>

        <div style={{ textAlign: 'center', background: '#F7F4ED', border: '1.5px solid #E0D5B0', borderRadius: 8, padding: '0.875rem' }}>
          <p style={{ fontSize: 13, color: '#888', margin: 0 }}>
            ليس لديك حساب؟{' '}
            <Link href="/signup" style={{ color: '#C9A84C', fontWeight: 700, textDecoration: 'none' }}>إنشاء حساب جديد</Link>
          </p>
        </div>

        <p style={{ textAlign: 'center', fontSize: 11, color: '#bbb', marginTop: '2rem', lineHeight: 1.6 }}>
          بتسجيل دخولك توافق على{' '}
          <Link href="/terms" style={{ color: '#C9A84C', textDecoration: 'none' }}>شروط الاستخدام</Link>
          {' '}و{' '}
          <Link href="/privacy-policy" style={{ color: '#C9A84C', textDecoration: 'none' }}>سياسة الخصوصية</Link>
        </p>
      </div>
    </div>
  )
}

// ✅ لازم Suspense هنا لأن SignInForm بتستخدم useSearchParams (لقراءة
// ?redirect=)، ونفس النمط المستخدم في app/shop/page.tsx
export default function SignInPage() {
  return (
    <Suspense fallback={null}>
      <SignInForm />
    </Suspense>
  )
}
