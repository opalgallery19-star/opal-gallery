// lib/site-url.ts
//
// مصدر واحد لدومين الموقع، يُستخدم في الـ sitemap والـ robots
// والـ metadata (Open Graph / structured data) عشان لو الدومين
// اتغيّر يوماً، تغيّره في مكان واحد بس (متغير البيئة) من غير
// ما تدور على كل ملف فيه رابط مكتوب صريح.
//
// اضبط NEXT_PUBLIC_SITE_URL في .env.local / إعدادات الاستضافة
// (بدون / في الآخر)، مثال: https://opalgallery.com
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://opal-gallery19.vercel.app'
