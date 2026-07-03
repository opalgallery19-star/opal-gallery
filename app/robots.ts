import { MetadataRoute } from 'next'

// ⚠️ غيّر الدومين ده لدومينك الحقيقي لما تشتريه وتربطه.
const BASE_URL = 'https://opal-gallery19.vercel.app'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // امنع جوجل من فهرسة صفحات الأدمن — مش لازم تظهر في نتائج البحث
        disallow: ['/admin', '/admin/'],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  }
}
