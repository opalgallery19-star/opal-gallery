# Opal Gallery — أوبال جاليري

متجر إلكتروني كامل للوحات الفنية: واجهة عربية (RTL) للعرض والشراء، ولوحة تحكم لإدارة المنتجات والطلبات والعروض.

A full e-commerce store for original and decorative paintings, built as a single Next.js application: an Arabic (RTL) storefront for browsing and buying, plus an admin dashboard for products, orders and offers.

- **المعاينة الحية | Live site:** <https://opal-gallery19.vercel.app>
- **المستودع | Repository:** <https://github.com/opalgallery19-star/opal-gallery>

---

## نظرة عامة | Overview

المشروع متجر حقيقي بيغطي دورة البيع كاملة: تصفح اللوحات، اختيار المقاس والإطار، السلة، إتمام الطلب مع حساب الشحن حسب المحافظة وأكواد الخصم، ثم متابعة حالة الطلب برقم الطلب والإيميل. وفي المقابل فيه لوحة تحكم كاملة لإدارة المخزون والطلبات والمحتوى.

The project covers a complete sales cycle: browse paintings, pick a size and frame, add to cart, check out with per-governorate shipping rates and promo codes, then track the order with its number and email. On the other side there is a full admin dashboard for stock, orders and content.

---

## التقنيات | Tech stack

| الطبقة / Layer | التقنية / Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack), React 19 |
| Language | TypeScript 5.7 |
| Styling | Tailwind CSS 4, shadcn/ui (Radix UI), next-themes |
| State | zustand (cart, auth), SWR |
| Backend | Supabase (Postgres, Auth, Storage, Realtime) |
| Email | Resend (transactional order-status emails) |
| Notifications | Web Push (VAPID) |
| Analytics | @vercel/analytics |
| Deploy | Vercel |

---

## التشغيل محليًا | Run locally

**المتطلبات | Requirements:** Node.js 20.9 أو أحدث، و npm. (Node.js 20.9+ and npm.)

```bash
git clone https://github.com/opalgallery19-star/opal-gallery.git
cd opal-gallery
npm install
cp .env.example .env.local   # ثم املأ القيم — then fill in your values
npm run dev
```

افتح <http://localhost:3000>. (Open <http://localhost:3000>.)

نسخة الإنتاج | Production build:

```bash
npm run build
npm start
```

> **مهم | Important:** التطبيق محتاج مشروع Supabase شغّال عشان يعرض بيانات. من غير المفاتيح، المشروع بيبني ويفتح عادي لكن في **وضع المعاينة** بدون منتجات (شوف [قاعدة البيانات](#قاعدة-البيانات--database)).
>
> The app needs a working Supabase project to show data. Without the keys it still builds and starts, but runs in **preview mode** with no products (see [Database](#قاعدة-البيانات--database)).

---

## متغيرات البيئة | Environment variables

كل المتغيرات في ملف واحد: `.env.local` (مأخوذ من `.env.example`). All variables live in `.env.local`, copied from `.env.example`.

| المتغير | Variable | مطلوب | Required | الوظيفة | Purpose |
| --- | --- | --- | --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | ✅ (مستحسن) | recommended | عنوان الموقع الكامل بدون `/` في الآخر، بيُستخدم في `sitemap.xml` و `robots.txt` وروابط canonical و Open Graph. Full site URL without a trailing slash, used by the sitemap, robots and canonical/OG tags. |
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | required | رابط مشروع Supabase. Your Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | required | المفتاح العام (anon) — آمن للعرض في المتصفح لأنه محمي بـ RLS. The public anon key, safe in the browser because RLS protects the data. |
| `SUPABASE_SERVICE_ROLE_KEY` | ⚙️ | server only | مفتاح الخدمة، بيتستخدم في مسارات السيرفر بس (تأكيد الدفع وإشعارات الطلبات) لتجاوز RLS. **لا تحطه في أي متغير يبدأ بـ `NEXT_PUBLIC_`.** Service-role key for server routes only (payment processing, order notifications). Never expose it to the client. |
| `RESEND_API_KEY` | ⚙️ | optional | إرسال إيميلات تغيّر حالة الطلب للعميل. Sends order-status emails to customers. |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | ⚙️ | optional | مفتاح إشعارات الويب العام (المتصفح). Public web-push key used in the browser. |
| `VAPID_PUBLIC_KEY` | ⚙️ | optional | نفس المفتاح لاستخدام السيرفر. Same key, read server-side. |
| `VAPID_PRIVATE_KEY` | ⚙️ | optional | المفتاح الخاص لإرسال الإشعارات من السيرفر — سرّي. Private key for sending push notifications — secret. |

مفاتيح VAPID بتتولد بـ `npx web-push generate-vapid-keys`. (Generate VAPID keys with `npx web-push generate-vapid-keys`.)

---

## قاعدة البيانات | Database

التطبيق بيقرأ ويكتب في Supabase، ومحتاج الجداول دي موجودة: `products`, `product_images`, `orders`, `order_tracking`, `site_settings`, `profiles`, `promo_codes`, `reviews`, `shipping_rates`, `framing_options`, `size_options`, `wishlists`, `custom_orders`, `analytics_events`, `waitlist`, `home_banners`, `card_settings`, `push_subscriptions`.

The app reads and writes in Supabase and expects these tables to exist: `products`, `product_images`, `orders`, `order_tracking`, `site_settings`, `profiles`, `promo_codes`, `reviews`, `shipping_rates`, `framing_options`, `size_options`, `wishlists`, `custom_orders`, `analytics_events`, `waitlist`, `home_banners`, `card_settings`, `push_subscriptions`.

**اللي موجود في المستودع | What this repository ships:**

- `supabase/migrations/` — 11 ملف migration بتغطي: تعديل المخزون والخصومات بشكل آمن (`decrement_stock_for_order`, `redeem_promo_code`)، جدول `home_banners` وإعدادات الكروت، جداول وأدوات إشعارات الويب (`push_subscriptions`, `save_push_subscription`, `delete_push_subscription`)، ستوري التصنيفات، وعروض بوقت انتهاء.
- 11 migration files covering: atomic stock decrement and promo-code redemption functions, `home_banners` and card settings, web-push subscriptions and their functions, category stories, and offers with an end date.

**اللي مش موجود | Not included:** الـ SQL اللي بينشئ باقي الجداول (`products`, `orders`, `site_settings`, `profiles`, …) ولا دالة `place_order` اللي بتنفّذ الطلب. الكلام ده موجود في مشروع Supabase بتاع المتجر نفسه، فلو بتفتح نسخة على مشروع Supabase جديد لازم تنشئ الجداول والدوال دي الأول. (The SQL that creates the remaining tables and the `place_order` function is not in this repository; a fresh Supabase project needs them created before the store can take orders.)

### وضع المعاينة | Preview mode

لو `NEXT_PUBLIC_SUPABASE_URL` أو `NEXT_PUBLIC_SUPABASE_ANON_KEY` مش موجودين، التطبيق بيبني ويفتح عادي وبيعرض شريط واضح فوق الصفحة إن قاعدة البيانات مش متصلة، بدل ما يرمي خطأ. (If either key is missing, the app still builds and starts, and shows a clear banner that no database is connected instead of throwing an error.)

---

## المزايا | Features

**المتجر | Storefront**

- صفحة رئيسية ببانرات متغيرة، تصنيفات، أحدث اللوحات، وعروض بعدّاد وقت.
- صفحة اللوحات بفلترة (القسم، الفنان، المقاس، السعر، اللون) وترتيب.
- صفحة اللوحة بتفاصيلها، اختيار المقاس والإطار، معرض صور، ونسبة الخصم.
- سلة ومفضلة، تسجيل دخول وإنشاء حساب (Supabase Auth).
- إتمام الطلب: بيانات الشحن، حساب الشحن حسب المحافظة، أكواد خصم، وخصم المخزون بشكل آمن.
- متابعة الطلب برقم الطلب والإيميل، وصفحة طلباتي، وطلب لوحة مخصصة برفع صورة.
- مدونة فنية، صفحات سياسات، و PWA (تثبيت على الشاشة الرئيسية + إشعارات).

**لوحة التحكم | Admin dashboard**

- إدارة المنتجات والصور والمخزون، والطلبات وحالاتها.
- البانرات وإعدادات الكروت والعروض وأكواد الخصم والتقييمات وأسعار الشحن والطلبات المخصصة.
- تحليلات الزيارات وإشعارات الطلبات الجديدة.

**SEO & performance**

- `sitemap.xml` و `robots.txt` ديناميك، Open Graph، بيانات وصفية لكل لوحة، صور محسّنة، وتحميل كسول للأقسام.

---

## بنية المشروع | Project structure

```
app/                 صفحات التطبيق (App Router)
  admin/             لوحة التحكم
  api/               مسارات السيرفر (الدفع، تتبع الطلب، الإشعارات)
  shop/              صفحة اللوحات وصفحة اللوحة
  checkout/ profile/ wishlist/ track-order/ blog/ …
components/          مكوّنات الواجهة (ui/ = مكوّنات shadcn/ui)
lib/                 عميل Supabase، الحالة، الأنواع، الإعدادات، المساعدات
supabase/
  migrations/        ملفات SQL للجداول والدوال
  functions/         Edge Function لإشعار الطلب الجديد
public/              الأيقونات، الصور، و service worker
styles/              تنسيقات إضافية
```

---

## الأوامر | Scripts

| الأمر | Command | الوظيفة | What it does |
| --- | --- | --- | --- |
| `npm run dev` | | سيرفر التطوير على المنفذ 3000. Dev server on port 3000. |
| `npm run build` | | بناء نسخة الإنتاج. Production build. |
| `npm start` | | تشغيل نسخة الإنتاج بعد البناء. Serve the production build. |

---

## ملاحظات | Notes

- واجهة الموقع عربية بالكامل (RTL)؛ أسماء الحقول والكود بالإنجليزي. (The UI is entirely Arabic and RTL; code and identifiers are in English.)
- صور اللوحات بتتخزن في Supabase Storage، والصور الثابتة في `public/`. (Product images live in Supabase Storage; static assets are in `public/`.)
- الأسعار بالجنيه المصري. (Prices are in EGP.)
