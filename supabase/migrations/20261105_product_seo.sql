-- ================================================================
-- حقول SEO لكل منتج (بتظهر في نتائج جوجل ولما اللينك يتشارك)
-- ================================================================
-- seo_title       : عنوان الصفحة في نتائج البحث
-- seo_description : الوصف تحت العنوان في نتائج البحث
-- seo_keywords    : كلمات مفتاحية (مفصولة بفاصلة)
-- لو أي حقل فاضي الموقع بيستخدم اسم اللوحة ووصفها تلقائي.
--
-- شغّل الملف مرة واحدة من Supabase → SQL Editor.
-- ================================================================

alter table public.products
  add column if not exists seo_title text,
  add column if not exists seo_description text,
  add column if not exists seo_keywords text;
