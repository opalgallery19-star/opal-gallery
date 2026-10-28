-- ================================================================
-- حجم الكروت الموحد لكل جهاز (ديسكتوب / تابلت / موبايل)
-- ================================================================
-- صف واحد في card_settings بـ id = 'size' فيه:
--   { "desktop": { "cardWidth": 90, "height": 260 }, "tablet": {...}, "mobile": {...} }
-- وبيتطبّق على كل الكروت (الرئيسية / المتجر / الأقسام) على نفس نوع الجهاز.
--
-- شغّل الملف مرة واحدة من Supabase → SQL Editor (بعد 20261027_category_cards.sql).
-- ================================================================

alter table public.card_settings
  drop constraint if exists card_settings_id_check;

alter table public.card_settings
  add constraint card_settings_id_check
  check (id in ('home', 'shop', 'category', 'size') or id like 'category:%');
