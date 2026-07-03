import { MetadataRoute } from 'next'
import { supabase } from '@/lib/supabase'

// ⚠️ غيّر الدومين ده لدومينك الحقيقي لما تشتريه وتربطه.
// لحد ما تشتري دومين، سيبه برابط الـ vercel.app بتاعك.
const BASE_URL = 'https://opal-gallery19.vercel.app'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // الصفحات الثابتة في الموقع (اللي منطقي تظهر في نتائج البحث فعلاً)
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${BASE_URL}/shop`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/about`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    // ملحوظة: /signin ، /signup ، /checkout ، /profile مش متضافين هنا عن قصد —
    // دي صفحات وظيفية خاصة بالمستخدم (تسجيل دخول / دفع / بروفايل)
    // مفيش أي فايدة إنها تظهر في نتائج بحث جوجل، وممكن كمان تعمل مشاكل
    // خصوصية لو اتفهرست وهي فاضية أو محتاجة تسجيل دخول.
  ]

  // جلب كل المنتجات من Supabase عشان كل صفحة لوحة تتضاف تلقائي
  const { data: products } = await supabase
    .from('products')
    .select('id, created_at')

  const productRoutes: MetadataRoute.Sitemap = (products || []).map((product) => ({
    url: `${BASE_URL}/shop/${product.id}`,
    lastModified: product.created_at ? new Date(product.created_at) : new Date(),
    changeFrequency: 'weekly',
    priority: 0.8,
  }))

  return [...staticRoutes, ...productRoutes]
}
