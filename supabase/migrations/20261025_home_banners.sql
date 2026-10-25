-- ================================================================
-- بانرات الصفحة الرئيسية (الهيرو) — بيتحكم فيها الأدمن من /admin/banners
-- ================================================================
-- كل صف = شريحة (slide) في الهيرو: صورة للكمبيوتر + صورة اختيارية للموبايل
-- + النصوص والزر. لو مفيش أي شريحة نشطة، الصفحة الرئيسية بترجع للهيرو
-- القديم (اللوحة المميزة في إطار)، فمفيش حاجة بتتكسر قبل ما تضيف أول بانر.
--
-- الصلاحيات: أي زائر يقدر يقرأ الشرائح النشطة، والكتابة للأدمن بس
-- (profiles.is_admin = true، نفس الشرط اللي بيستخدمه الكود في lib/store.ts).
-- الصور بتتخزن في نفس الـ bucket بتاع المنتجات (products) تحت مجلد banners/.
-- ================================================================

create table if not exists public.home_banners (
  id            uuid primary key default gen_random_uuid(),
  sort_order    integer     not null default 0,
  is_active     boolean     not null default true,
  image_desktop text        not null,
  image_mobile  text,
  eyebrow       text,
  title         text        not null default '',
  subtitle      text,
  button_text   text,
  button_link   text,
  text_position text        not null default 'right'
                check (text_position in ('right', 'center', 'left')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index if not exists home_banners_sort_idx
  on public.home_banners (sort_order, created_at);

alter table public.home_banners enable row level security;

drop policy if exists "home_banners_public_read" on public.home_banners;
create policy "home_banners_public_read"
  on public.home_banners
  for select
  using (
    is_active = true
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true)
  );

drop policy if exists "home_banners_admin_write" on public.home_banners;
create policy "home_banners_admin_write"
  on public.home_banners
  for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true));
