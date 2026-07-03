import { MetadataRoute } from 'next'

// ⚠️ غيّر الدومين ده لدومينك الحقيقي لما تشتريه وتربطه.
const BASE_URL = 'https://opal-gallery19.vercel.app'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // امنع جوجل من فهرسة الصفحات دي — كلها إما إدارية أو خاصة بالمستخدم
        // ومفيش أي فايدة إنها تظهر في نتائج البحث (وبعضها فيه بيانات حساسة)
        disallow: [
          '/admin',
          '/admin/',
          '/api',
          '/api/',
          '/auth',
          '/auth/',
          '/signin',
          '/signup',
          '/checkout',
          '/profile',
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  }
}
