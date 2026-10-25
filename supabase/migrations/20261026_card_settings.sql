-- ================================================================
-- التحكم في شكل الكروت (الرئيسية / المتجر / الأقسام) من /admin/cards
-- ================================================================
-- 1) جدول card_settings: صف لكل نوع كارت ('home' | 'shop' | 'category')
--    والإعدادات في عمود jsonb (تكبير الصورة، الإزاحة، الارتفاع، طريقة العرض،
--    ألوان الكارت...). ده بيطبّق على كل الكروت من النوع ده مع بعض.
-- 2) عمود products.card_settings: تخصيص لوحة بعينها، بالشكل
--    { "home": { ... }, "shop": { ... } } — وأي قيمة هنا بتغلب إعدادات الكل.
--
-- الصلاحيات: أي زائر يقرأ، والكتابة للأدمن بس (profiles.is_admin = true)
-- زي جدول home_banners. شغّل الملف مرة واحدة من Supabase → SQL Editor.
-- ================================================================

create table if not exists public.card_settings (
  id          text primary key check (id in ('home', 'shop', 'category')),
  settings    jsonb       not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

alter table public.card_settings enable row level security;

drop policy if exists "card_settings_public_read" on public.card_settings;
create policy "card_settings_public_read"
  on public.card_settings
  for select
  using (true);

drop policy if exists "card_settings_admin_write" on public.card_settings;
create policy "card_settings_admin_write"
  on public.card_settings
  for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true));

alter table public.products
  add column if not exists card_settings jsonb not null default '{}'::jsonb;
