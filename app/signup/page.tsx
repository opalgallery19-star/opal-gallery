'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/lib/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Loader2, Eye, EyeOff, Palette } from 'lucide-react'
import { toast } from 'sonner'

export default function SignUpPage() {
  const router = useRouter()
  const { signUp, isLoading } = useAuthStore()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [confirmed, setConfirmed] = useState(false) // ✅ شاشة "تحقق من إيميلك"
  const [emailExists, setEmailExists] = useState(false) // ✅ شاشة "الحساب موجود بالفعل"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name || !email || !password || !confirmPassword) {
      toast.error('يرجى ملء جميع الحقول')
      return
    }
    if (password !== confirmPassword) {
      toast.error('كلمتا المرور غير متطابقتين')
      return
    }
    if (password.length < 6) {
      toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل')
      return
    }

    const result = await signUp(email, password, name)

    if (result.success) {
      if (result.needsConfirmation) {
        setConfirmed(true)
      } else {
        toast.success('تم إنشاء الحساب بنجاح')
        router.push('/')
      }
    } else if (result.error?.includes('مسجل مسبقاً')) {
      // ✅ الحساب موجود قبل كده — شاشة مخصصة بدل toast عابر
      setEmailExists(true)
    } else {
      toast.error(result.error || 'حدث خطأ في إنشاء الحساب')
    }
  }

  // ✅ شاشة "الحساب موجود بالفعل"
  if (emailExists) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md border-primary/20 text-center">
          <CardHeader className="space-y-4">
            <div className="text-5xl">👋</div>
            <CardTitle className="text-2xl font-bold">الحساب ده موجود بالفعل</CardTitle>
            <CardDescription className="text-base leading-relaxed">
              البريد الإلكتروني
              <span className="font-bold text-primary block mt-1" dir="ltr">{email}</span>
              مسجل بالفعل عندنا، جرّب تسجل دخولك أو استخدم "نسيت كلمة المرور"
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-col gap-3">
            <Button className="w-full bg-primary hover:bg-primary/90" onClick={() => router.push('/signin')}>
              تسجيل الدخول
            </Button>
            <Button variant="outline" className="w-full" onClick={() => setEmailExists(false)}>
              استخدام إيميل تاني
            </Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  // ✅ شاشة "تحقق من إيميلك"
  if (confirmed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md border-primary/20 text-center">
          <CardHeader className="space-y-4">
            <div className="text-5xl">📧</div>
            <CardTitle className="text-2xl font-bold">تحقق من بريدك الإلكتروني</CardTitle>
            <CardDescription className="text-base leading-relaxed">
              أرسلنا رابط تأكيد إلى
              <span className="font-bold text-primary block mt-1">{email}</span>
              افتح الإيميل واضغط على الرابط لتفعيل حسابك
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              لم يصلك الإيميل؟ تحقق من مجلد الـ Spam
            </p>
          </CardContent>
          <CardFooter className="flex flex-col gap-3">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => router.push('/signin')}
            >
              العودة لتسجيل الدخول
            </Button>
          </CardFooter>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
      </div>

      <Card className="w-full max-w-md relative z-10 border-primary/20">
        <CardHeader className="text-center space-y-4">
          <Link href="/" className="inline-flex items-center justify-center gap-2 mb-2">
            <Palette className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold text-gradient-gold font-serif">opal gallery</span>
          </Link>
          <CardTitle className="text-2xl font-bold">إنشاء حساب جديد</CardTitle>
          <CardDescription>
            أدخل بياناتك للانضمام إلى عائلة opal gallery
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">الاسم الكامل</Label>
              <Input
                id="name" type="text" placeholder="أدخل اسمك الكامل"
                value={name} onChange={(e) => setName(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">البريد الإلكتروني</Label>
              <Input
                id="email" type="email" placeholder="example@email.com"
                value={email} onChange={(e) => setEmail(e.target.value)}
                className="text-left" dir="ltr" disabled={isLoading}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">كلمة المرور</Label>
              <div className="relative">
                <Input
                  id="password" type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••" value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="text-left pl-10" dir="ltr" disabled={isLoading}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">تأكيد كلمة المرور</Label>
              <Input
                id="confirmPassword" type={showPassword ? 'text' : 'password'}
                placeholder="••••••••" value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="text-left" dir="ltr" disabled={isLoading}
              />
            </div>
          </CardContent>

          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={isLoading}>
              {isLoading ? (
                <><Loader2 className="ml-2 h-4 w-4 animate-spin" />جاري إنشاء الحساب...</>
              ) : (
                'إنشاء حساب'
              )}
            </Button>

            <p className="text-sm text-muted-foreground text-center">
              لديك حساب بالفعل؟{' '}
              <Link href="/signin" className="text-primary hover:underline font-medium">
                تسجيل الدخول
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
