import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { DEVELOPER_EMAIL } from '@/lib/dev-config'

// ================================================================
// ✅ حماية بسيطة ضد Open Redirect: نفس المنطق المستخدم في صفحة
// /signin — نقبل بس مسارات داخلية نسبية قبل ما نستخدمها في التوجيه.
// ================================================================
function getSafeRedirect(value: string | null): string | null {
  if (!value) return null
  if (!value.startsWith('/') || value.startsWith('//')) return null
  return value
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const redirectTarget = getSafeRedirect(requestUrl.searchParams.get('redirect'))

  if (code) {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
    const { data } = await supabase.auth.exchangeCodeForSession(code)

    // ✅ لو اللي دخل بجوجل هو إيميل المطور بالظبط، وديه على طول لصفحة /dev
    // (أولوية عن أي redirect، زي نفس القرار في صفحة /signin)
    const email = data?.session?.user?.email
    if (email && email.toLowerCase() === DEVELOPER_EMAIL.toLowerCase()) {
      return NextResponse.redirect(`${requestUrl.origin}/dev`)
    }
  }

  // ✅ لو فيه وجهة رجوع محفوظة (زي /custom-order) وديه لها، وإلا الصفحة الرئيسية
  return NextResponse.redirect(`${requestUrl.origin}${redirectTarget || ''}`)
}
