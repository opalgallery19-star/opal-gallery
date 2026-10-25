-- ================================================================
-- تحكم في كل قسم (تسوق حسب القسم) لوحده — شكل الكارت + صورته
-- ================================================================
-- جدول card_settings كان بيقبل 3 قيم بس في id ('home' | 'shop' | 'category').
-- دلوقتي كمان بيقبل صف لكل قسم بالشكل: 'category:<id القسم>'
-- والإعدادات (jsonb) هي نفس إعدادات الكارت + مفتاح "image" لصورة القسم.
-- أي قيمة هنا بتغلب إعدادات «كروت الأقسام» العامة للقسم ده بس.
--
-- شغّل الملف مرة واحدة من Supabase → SQL Editor (بعد ملف 20261026_card_settings.sql).
-- ================================================================

alter table public.card_settings
  drop constraint if exists card_settings_id_check;

alter table public.card_settings
  add constraint card_settings_id_check
  check (id in ('home', 'shop', 'category') or id like 'category:%');
