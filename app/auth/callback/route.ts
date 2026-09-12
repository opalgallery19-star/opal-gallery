import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'
import { DEVELOPER_EMAIL } from '@/lib/dev-config'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')

  if (code) {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
    const { data } = await supabase.auth.exchangeCodeForSession(code)

    // ✅ لو اللي دخل بجوجل هو إيميل المطور بالظبط، وديه على طول لصفحة /dev
    const email = data?.session?.user?.email
    if (email && email.toLowerCase() === DEVELOPER_EMAIL.toLowerCase()) {
      return NextResponse.redirect(`${requestUrl.origin}/dev`)
    }
  }

  return NextResponse.redirect(requestUrl.origin)
}
