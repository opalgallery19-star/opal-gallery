-- ================================================================
-- Atomic stock decrement for checkout
-- ================================================================
-- المشكلة القديمة: تقليل المخزون كان بيحصل على المتصفح بخطوتين
-- منفصلتين (SELECT stock ثم UPDATE stock = old - qty). لو طلبين
-- على نفس المنتج (آخر قطعة مثلاً) وصلوا في نفس اللحظة، كل واحد
-- منهم بيقرا نفس القيمة القديمة قبل ما التاني يعمل UPDATE، فالاتنين
-- بينجحوا ويتم بيع قطعة مش موجودة فعليًا (race condition كلاسيكي).
--
-- الحل: فانكشن واحدة في قاعدة البيانات بتعمل كل التحديثات جوه
-- transaction واحدة، وكل UPDATE بيتحقق من الكمية المتاحة في نفس
-- الجملة (WHERE stock >= quantity) بدل ما يعتمد على قراءة سابقة.
-- الـ UPDATE في بوستجرس بياخد row-level lock تلقائيًا، فلو طلبين
-- جم في نفس اللحظة على نفس المنتج، التاني هيستنى لحد ما الأول
-- يخلص ويشوف القيمة المحدثة فعليًا، مش القيمة القديمة.
--
-- لو أي منتج في الطلب مخزونه مش كافي، الفانكشن بترمي exception،
-- وبما إنها كلها جوه نفس الـ transaction، كل التحديثات اللي حصلت
-- قبل كده في نفس الاستدعاء بترجع لأصلها تلقائيًا (rollback)، يعني
-- إما كل عناصر الطلب بتتخصم أو مفيش حاجة بتتخصم خالص.
-- ================================================================

create or replace function public.decrement_stock_for_order(items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  item jsonb;
  v_product_id text;
  v_quantity integer;
  v_updated_rows integer;
  v_failed jsonb := '[]'::jsonb;
begin
  if items is null or jsonb_array_length(items) = 0 then
    return jsonb_build_object('success', true);
  end if;

  for item in select * from jsonb_array_elements(items)
  loop
    v_product_id := item->>'productId';
    v_quantity := coalesce((item->>'quantity')::integer, 0);

    if v_product_id is null or v_quantity <= 0 then
      continue;
    end if;

    -- تحديث ذرّي: الشرط stock >= v_quantity بيتحقق داخل نفس
    -- جملة الـ UPDATE، فمفيش فرصة إن قيمة قديمة تتقرأ وتتستخدم
    -- بعد ما تتغيّر من عملية تانية في نفس اللحظة.
    update public.products
    set stock = stock - v_quantity
    where id::text = v_product_id
      and stock >= v_quantity;

    get diagnostics v_updated_rows = row_count;

    if v_updated_rows = 0 then
      v_failed := v_failed || jsonb_build_object(
        'productId', v_product_id,
        'requestedQuantity', v_quantity
      );
    end if;
  end loop;

  if jsonb_array_length(v_failed) > 0 then
    -- الاستثناء ده بيلغي كل تحديثات المخزون اللي حصلت في هذا
    -- الاستدعاء (rollback كامل)، فمفيش خصم جزئي لطلب فشل.
    raise exception 'INSUFFICIENT_STOCK:%', v_failed::text
      using errcode = 'P0001';
  end if;

  return jsonb_build_object('success', true);
end;
$$;

comment on function public.decrement_stock_for_order(jsonb) is
  'تخصم مخزون كل عناصر الطلب في transaction واحدة وبشكل ذرّي. لو أي عنصر مخزونه غير كافٍ، بترجع كل التحديثات (rollback) وبترمي exception بالتفاصيل.';

-- الفانكشن دي هتتنادى من route السيرفر (process-payment) باستخدام
-- الـ service role key بس — مش من المتصفح مباشرة.
revoke all on function public.decrement_stock_for_order(jsonb) from public;
grant execute on function public.decrement_stock_for_order(jsonb) to service_role;
