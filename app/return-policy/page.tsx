import Link from 'next/link'
import { LegalPageLayout, LegalSection } from '@/components/legal/legal-page-layout'
import { getSiteSettings } from '@/lib/site-settings'

export const metadata = {
  title: 'سياسة الاسترجاع والاستبدال',
  description: 'كل ما تحتاج معرفته عن استرجاع أو استبدال طلبك من Opal Gallery',
}

export default async function ReturnPolicyPage() {
  const settings = await getSiteSettings()

  return (
    <LegalPageLayout
      eyebrow="RETURNS & REFUNDS"
      title="سياسة الاسترجاع والاستبدال"
      subtitle="نريدك أن تكون راضيًا تمامًا عن لوحتك، وإليك كيف يعمل الاسترجاع والاستبدال"
      lastUpdated="سبتمبر 2026"
    >
      <LegalSection title="١. مدة الاسترجاع">
        <p>
          يمكنك طلب استرجاع أو استبدال أي منتج جاهز (غير مخصص) خلال <strong>١٤ يومًا</strong>{' '}
          من تاريخ استلام الطلب، بشرط أن يكون المنتج في حالته الأصلية دون استخدام أو تلف،
          وبتغليفه الأصلي إن أمكن.
        </p>
      </LegalSection>

      <LegalSection title="٢. المنتجات غير القابلة للاسترجاع">
        <ul style={{ paddingRight: 20, listStyle: 'disc' }}>
          <li>
            اللوحات المخصصة (Custom Orders) المنفَّذة خصيصًا حسب طلب العميل — غير قابلة
            للاسترجاع أو الاستبدال إلا في حالة وجود عيب تصنيع أو خطأ من جانبنا في التنفيذ.
          </li>
          <li>المنتجات المعروضة ضمن عروض التصفية النهائية إذا ذُكر ذلك صراحة عند الشراء.</li>
          <li>أي منتج وصل تالفًا نتيجة سوء استخدام من العميل بعد الاستلام.</li>
        </ul>
      </LegalSection>

      <LegalSection title="٣. حالات الاستبدال أو الاسترجاع المجاني">
        <p>نتحمل كامل تكلفة الشحن والاسترجاع في الحالات التالية:</p>
        <ul style={{ paddingRight: 20, listStyle: 'disc', marginTop: 8 }}>
          <li>وصول المنتج تالفًا أو مكسورًا نتيجة سوء التغليف أو النقل.</li>
          <li>استلام منتج مختلف عن الذي تم طلبه فعليًا.</li>
          <li>وجود عيب واضح في التصنيع أو جودة الطباعة/اللوحة.</li>
        </ul>
        <p style={{ marginTop: 8 }}>
          في هذه الحالات، برجاء التواصل معنا خلال ٤٨ ساعة من الاستلام مع صور واضحة للمنتج
          والتغليف لتسريع إجراءات المعالجة.
        </p>
      </LegalSection>

      <LegalSection title="٤. خطوات طلب الاسترجاع">
        <ol style={{ paddingRight: 20, listStyle: 'decimal' }}>
          <li>تواصل معنا عبر البريد الإلكتروني أو الهاتف الموضح أدناه خلال المدة المسموح بها.</li>
          <li>أرفق رقم الطلب وصورة للمنتج (خصوصًا في حالة وجود عيب أو تلف).</li>
          <li>بعد الموافقة، سنرسل لك تعليمات إعادة الشحن أو نرتّب استلام المنتج منك.</li>
          <li>يتم رد المبلغ أو استبدال المنتج بعد فحص الحالة المستلمة.</li>
        </ol>
      </LegalSection>

      <LegalSection title="٥. مدة ووسيلة رد المبلغ">
        <p>
          بعد الموافقة على طلب الاسترجاع واستلام المنتج، يتم رد المبلغ خلال{' '}
          <strong>٥ إلى ١٠ أيام عمل</strong>. يتم رد المبلغ بنفس وسيلة الدفع المستخدمة في
          الطلب الأصلي (تحويل للمحفظة الإلكترونية، أو نقدًا/بالاتفاق في حالة الدفع عند
          الاستلام).
        </p>
      </LegalSection>

      <LegalSection title="٦. تكلفة الشحن في حالة تغيير الرأي">
        <p>
          إذا كان سبب الاسترجاع هو تغيير رأيك فقط (وليس عيبًا أو خطأً من جانبنا)، فقد يتم خصم
          تكلفة الشحن الأصلية والمرتجعة من قيمة المبلغ المسترد.
        </p>
      </LegalSection>

      <LegalSection title="٧. تتبع الطلب">
        <p>
          يمكنك متابعة حالة طلبك في أي وقت من صفحة{' '}
          <Link href="/track-order" style={{ color: '#A07830', textDecoration: 'underline' }}>
            تتبع الطلب
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection title="٨. تواصل معنا">
        <p>
          لأي استفسار بخصوص الاسترجاع أو الاستبدال، تواصل معنا على {settings.contact.email}{' '}
          أو {settings.contact.phone}، أو من{' '}
          <Link href="/contact-us" style={{ color: '#A07830', textDecoration: 'underline' }}>
            صفحة تواصل معنا
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPageLayout>
  )
}
