// app/api/geo/route.ts
//
// بيرجّع المكان التقريبي للزائر (دولة + مدينة) من headers اللي Vercel بيضيفها.
// مفيش بيانات حساسة هنا، ومبنخزنش الـ IP نفسه.

import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const countryCode = request.headers.get('x-vercel-ip-country')
  const cityRaw = request.headers.get('x-vercel-ip-city')

  let city: string | null = null
  try {
    city = cityRaw ? decodeURIComponent(cityRaw) : null
  } catch {
    city = cityRaw
  }

  let country: string | null = null
  try {
    country = countryCode
      ? new Intl.DisplayNames(['ar'], { type: 'region' }).of(countryCode) ?? null
      : null
  } catch {
    country = countryCode
  }

  return NextResponse.json(
    { country, city },
    { headers: { 'Cache-Control': 'no-store' } }
  )
}
