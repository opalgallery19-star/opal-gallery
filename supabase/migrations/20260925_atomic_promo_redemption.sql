-- ================================================================
-- Atomic promo code redemption
-- ================================================================
-- نفس فئة المشكلة اللي كانت في المخزون: زيادة used_count لكوبون
-- الخصم كانت بتحصل من المتصفح بخطوتين منفصلتين (قراءة القيمة
-- الحالية، بعدين كتابة "القيمة + 1"). لو اتنين عملاء استخدموا نفس
-- الكوبون المحدود (max_uses) في نفس اللحظة بالظبط، الاتنين ممكن
-- يعدّوا فحص الحد الأقصى، وبعدين الكتابتين بيبنوا على نفس القيمة
-- القديمة (lost update)، فالكوبون يتستخدم أكتر من المرات المسموحة،
-- أو العداد النهائي يطلع غلط.
--
-- الحل: تحديث ذرّي واحد بيتحقق من كل الشروط (نشط، مش منتهي، لسه
-- تحت الحد الأقصى) في نفس جملة الـ UPDATE، فبوستجرس بياخد قفل على
-- الصف ده ويمنع أي عملية تانية تشتغل عليه في نفس اللحظة.
-- ================================================================

create or replace function public.redeem_promo_code(p_promo_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_updated_rows integer;
begin
  update public.promo_codes
  set used_count = used_count + 1
  where id::text = p_promo_id
    and is_active = true
    and (expires_at is null or expires_at > now())
    and (max_uses is null or used_count < max_uses)
  ;

  get diagnostics v_updated_rows = row_count;

  if v_updated_rows = 0 then
    -- إما الكود مش موجود/مش نشط، أو منتهي الصلاحية، أو وصل للحد
    -- الأقصى لعدد مرات الاستخدام (بما فيها اللحظة اللي استخدمه فيها
    -- عميل تاني قبلك بجزء من الثانية).
    raise exception 'PROMO_CODE_UNAVAILABLE' using errcode = 'P0001';
  end if;

  return jsonb_build_object('success', true);
end;
$$;

comment on function public.redeem_promo_code(text) is
  'يزوّد عداد استخدام كوبون الخصم بشكل ذرّي، مع إعادة التحقق من صلاحيته وحده الأقصى في نفس اللحظة، لمنع تجاوز max_uses عند استخدام متزامن.';

revoke all on function public.redeem_promo_code(text) from public;
grant execute on function public.redeem_promo_code(text) to service_role;
