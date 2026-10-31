-- ================================================================
-- Opal Gallery: جدول اشتراكات الإشعارات (Web Push)
-- شغّله مرة واحدة من Supabase → SQL Editor → Run (آمن لو اتشغل أكتر من مرة)
-- ================================================================

create table if not exists public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references auth.users(id) on delete cascade,
  endpoint    text not null unique,
  p256dh      text not null,
  auth        text not null,
  created_at  timestamptz not null default now()
);

create index if not exists push_subscriptions_user_id_idx
  on public.push_subscriptions (user_id);

-- القفل: الزوار مايقدروش يقروا/يعدلوا الجدول مباشرة (فيه مفاتيح الاشتراك).
-- السيرفر (service_role) بيتخطى RLS وبيبعت الإشعارات.
alter table public.push_subscriptions enable row level security;

drop policy if exists "push_subscriptions_admin_all" on public.push_subscriptions;
create policy "push_subscriptions_admin_all"
  on public.push_subscriptions
  for all
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.is_admin = true));

-- حفظ الاشتراك: دالة آمنة بتشتغل لأي زائر (حتى لو مش مسجل دخول).
-- لو المستخدم مسجل دخول بيتربط الاشتراك بحسابه (مهم عشان إشعارات الأدمن
-- وإشعارات حالة الطلب)، ولو الاشتراك موجود قبل كده بيتحدّث بدل ما يفشل.
create or replace function public.save_push_subscription(
  p_endpoint text,
  p_p256dh   text,
  p_auth     text
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set p256dh  = excluded.p256dh,
        auth    = excluded.auth,
        user_id = coalesce(auth.uid(), public.push_subscriptions.user_id);
end;
$$;

-- إلغاء الاشتراك
create or replace function public.delete_push_subscription(p_endpoint text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.push_subscriptions where endpoint = p_endpoint;
end;
$$;

grant execute on function public.save_push_subscription(text, text, text) to anon, authenticated;
grant execute on function public.delete_push_subscription(text) to anon, authenticated;
