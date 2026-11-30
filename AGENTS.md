# AGENTS.md — دستور مشروع دليل الصنايعية (Elephant Memory)

> هذا الملف هو الدستور التنفيذي الملزم للـ Orchestrator وكل Sub-agent. أي كود يخالف بنداً هنا يُرفض ويُعاد بناؤه قبل عرضه على المستخدم.

---

## 1. المراجع الثابتة (Source of Truth)
اقرأ الملفات التالية قبل التخطيط أو كتابة أي كود، ولا تعدّلها إلا بتوجيه صريح من المستخدم:
- `docs/SPEC.md` — نطاق المشروع، رحلات المستخدمين، وقائمة الممنوعات (`Out of Scope`).
- `docs/SCHEMA.sql` — الجداول، الـ View (`public_technicians`)، دوال الـ RPC، وسياسات RLS و Storage.
- `docs/DESIGN.md` — متغيرات الثيم (`globals.css`)، ربط Tailwind v4، خط `Cairo`، وقواعد RTL والموبايل.
- `design_draft.md` و `concepts_brief.md` — التصميم التقني المعتمد وخطة المهام المرحلية.
- **أولوية المراجع عند التعارض (Conflict Precedence):** عند استخدام أي مهارة تصميم خارجية (مثل `impeccable` أو `web-design-guidelines`)، تكون الأولوية العليا دائماً لـ `AGENTS.md` و `docs/DESIGN.md` في:
  1. الـ Semantic Tokens من `globals.css` فقط (ممنوع الألوان الخام وممنوع `dark:` اليدوي، والاستثناء الوحيد المعتمد هو `bg-black/60` و `bg-black/75` للـ Backdrop).
  2. اللغة العربية وخط `Cairo` واتجاه `RTL`: ممنوع `tracking-wider`/`tracking-widest` على النصوص العربية، استخدام الخصائص المنطقية فقط (`ps/pe/ms/me/start/end/text-start`)، وعرض الأرقام والهواتف والتواريخ بـ `dir="ltr" tabular-nums`.
  3. البنية المعمارية: صقل بصري فقط (ممنوع لمس `queries.ts` أو `actions.ts` أو `proxy.ts`)، كل المكونات داخل `components/`، وبحد أقصى 300 سطر لكل ملف.

---

## 2. بروتوكول التشغيل (Orchestrator & Sub-agents)
- **فصل الأدوار:** الموديل الرئيسي (Orchestrator) يدير الخطة ويفوّض التنفيذ فقط، ولا يكتب كود الميزات بنفسه؛ كل مهمة منفردة تُنفَّذ عبر **Sub-agent مستقل بذاكرة نظيفة**.
- **عزل النطاق:** مهمة واحدة فقط في كل جولة، دون لمس ملفات خارج نطاقها. أثناء العمل على أي تطبيق من التطبيقات الثلاثة (`admin-app` أو `client-app` أو `technician-app`) يُحظر تماماً لمس ملفات التطبيقات الأخرى.
- **مراجعة إلزامية قبل العرض:** بعد عودة أي Sub-agent، يفحص الـ Orchestrator الكود الناتج فعلياً ضد **بوابة الفحص (القسم 7)**؛ إن وُجدت مخالفة يأمر بإصلاحها قبل عرض النتيجة للمستخدم.
- **نقطة توقف بشرية:** بعد نجاح البناء والفحص، اعرض ملخص الملفات وخطوة الاختبار اليدوي ثم **توقف وانتظر تأكيد المستخدم** قبل عمل `git commit` أو إطلاق المهمة التالية.

---

## 3. الستاك وسياسة الإصدارات
- **أحدث إصدار مستقر فقط (`@latest`):** استخدام أحدث الإصدارات المستقرة من Next.js (App Router + `src/`)، React، TypeScript، Tailwind CSS v4، `@supabase/supabase-js`، `@supabase/ssr`، و `lucide-react`.
- **ممنوع النسخ التجريبية:** حظر تام لأي حزمة تحمل `canary` أو `beta` أو `rc` أو `alpha`.
- **توحيد التطبيقات الثلاثة:** يجب أن تطابق ملفات `package.json` في `client-app` و `technician-app` أرقام الإصدارات المثبتة في `admin-app/package.json`.
- **التوافق الفعلي:** على كل Sub-agent قراءة `package.json` والالتزام بـ APIs الإصدار المثبت فعلياً (مثل `src/proxy.ts` بدلاً من `middleware.ts` في Next.js 16+، و `await cookies()` / `await params`).

---

## 4. البنية المعمارية وفصل اللوجيك (Feature-Based)

### خريطة المجلدات والمسؤوليات
| المسار | الدور الحصري | الاتصال بـ Supabase |
|---|---|---|
| `src/app/**/page.tsx`, `layout.tsx` | مسارات وهيكل خفيف فقط (Thin Pages/Layouts) | **ممنوع نهائياً** |
| `src/app/**/route.ts` | نقاط استقبال مثل `/auth/callback` و `/auth/confirm` و `/auth/signout` و `/api/revalidate` و `/api/track` | مسموح عبر `server.ts` أو `public.ts` |
| `src/features/<feature>/queries.ts` | قراءة البيانات والتحقق من الصلاحيات (Server-side) | مسموح عبر `server.ts` أو `public.ts` (مع حظر `server.ts` في قراءات الدليل العام لـ `client-app`) |
| `src/features/<feature>/actions.ts` | الكتابة، الـ RPCs، والتحقق (`"use server"`) | مسموح عبر `server.ts` أو `public.ts` |
| `src/features/<feature>/components/` | واجهات الميزة (تستقبل `props` وتنادي `actions.ts`) | **ممنوع نهائياً** |
| `src/components/ui/` و `layout/` | مكونات شكلية صمّاء وقابلة لإعادة الاستخدام | **ممنوع نهائياً** |
| `src/lib/supabase/client.ts`, `server.ts` | تهيئة عملاء Supabase للجلسات والمصادقة (بكوكي معزول لكل تطبيق) | البنية التحتية |
| `src/lib/supabase/public.ts` | تهيئة عميل Supabase العام وعديم الحالة (`createPublicClient`) لقراءات الدليل العام والتتبع في `client-app` وكذلك قراءات الصفحة التعريفية العامة في `technician-app` | البنية التحتية (عام فقط) |
| `src/lib/cache/` | محرك وسوم الكاش (`CACHE_TAGS`) ومغلف `cachedQuery` لإدارة كاش ISR | لا ينطبق |
| `src/lib/revalidate-client.ts` | إرسال إبطال الكاش غير المانع (`REVALIDATION_SECRET` + `CLIENT_APP_URL`) من `admin-app` و `technician-app` | لا ينطبق |
| `src/lib/storage.ts` | رفع الصور، ضغطها، `Signed URLs`، و `buildAvatarUrl()` | مسموح (Storage فقط) |
| `src/lib/constants.ts` | بيانات الإدارة المركزية (`getAdminContact()`، بيانات الدفع، حقوق المطور) | لا ينطبق |
| `src/lib/utils.ts` | دوال مساعدة (توحيد أرقام الهواتف، التواريخ، ألوان المهن) | لا ينطبق |

### قواعد الاستعلامات والكاش ومصادقة العملاء في الدليل العام (`client-app`)
- **عميل عام عديم الحالة (Stateless) لمسارات الدليل العام والتتبع:** إلزامية استخدام `createPublicClient` أو `publicClient` المستورد من `@/lib/supabase/public` في كافة استعلامات الدليل العام (`home`, `categories`, `technicians`, `search`, `favorites`, `requests`, `sitemap`, والقراءة العامة للتقييمات المنشورة) وفي مسار تتبع التفاعل (`POST /api/track`)، مع الحظر التام لاستدعاء `cookies()` أو `headers()` (للجلسات) أو `server.ts` داخل `layout.tsx` أو مسارات الدليل العام أو `/api/track` لضمان كاش ISR وتوليد ساكن فائق السرعة. (تُغلف قوائم التصفح بـ `cachedQuery` مع رمي أخطاء DB لمنع تسمم الكاش لمدة 24 ساعة، بينما تُنفذ نصوص البحث الحرة `?q=` مباشرة عبر `createPublicClient` دون تخزين مفاتيح غير محدودة في `unstable_cache`).
- **قواعد مسار `POST /api/track` والـ GA4 في `client-app`:**
  - `POST /api/track` (`src/app/api/track/route.ts`) يستخدم `createPublicClient()` حصراً بدون أي كوكيز أو جلسات، ويتحقق من تطابق نفس الأصل عبر ترويسات `Origin` / `Referer` (يرفض `403` لغير نفس الأصل)، ويتجاهل User-Agents الخاصة بالبوتات (`204`)، ويمرر `process.env.TRACKING_SECRET` إلى `rpc('track_technician_event')` (يرجع `500` إذا غاب `TRACKING_SECRET`).
  - تفعيل `GA4` عبر `NEXT_PUBLIC_GA_MEASUREMENT_ID` يكون في العميل فقط (`next/script` `afterInteractive`) دون أي مساس بكاش ISR.
- **عزل مصادقة العملاء الاختيارية في `client-app`:** يُسمح باستخدام `@/lib/supabase/client.ts` (في Client Islands و `<ClientSessionProvider>` بالمتصفح فقط) و `@/lib/supabase/server.ts` بكوكي معزول (`sb-client-auth`) **حصراً** داخل مسارات `/auth/*` و `/complete-profile` و `/reset-password` و `/account` وفي `actions` الخاصة بـ `client-auth` و `reviews`، ولا يُفرض تسجيل الدخول على التصفح أو البحث أو الاتصال أو المفضلة أو نموذج التواصل (`home/actions.ts` الذي يستخدم `createPublicClient` بالإدراج فقط) أو طلب فني عبر المنصة (`requests/actions.ts` عبر `submit_service_request` في `createPublicClient`).
- **التغليف الموحد بـ `cachedQuery`:** إلزامية تغليف دوال القراءة الحتمية العامة في `queries.ts` (ما عدا `getSitemapEntries` لتفادي حد `2MB`، واستعلامات البحث النصي الحر `?q=`) بمغلف `cachedQuery` مع تمرير الوسوم المناسبة من `CACHE_TAGS` وتعيين `revalidate: 86400` كصمام أمان زمني، مع رمي أخطاء Supabase داخل الدالة المغلفة وعدم ابتلاعها داخل الكاش.
- **الحظر الصارم لـ `SELECT *`:** يُمنع منعاً باتاً كتابة `select('*')` في كافة الاستعلامات والميزات عبر التطبيقات الثلاثة؛ يجب كتابة أسماء الأعمدة الصريحة حصراً (مثل `select('id, full_name, slug, ...')`) لتقليل حجم الذاكرة وحزم الشبكة المنقولة.

### الميزات المعتمدة لكل تطبيق
- **`admin-app/src/features/`** (بورت `3001`): `auth` · `overview` · `taxonomy` · `technicians` · `subscriptions` · `messages` · `service-requests` · `reviews` · `users`
- **`client-app/src/features/`** (بورت `3000`): `home` · `categories` · `technicians` · `search` · `favorites` · `requests` · `about` · `legal` · `client-auth` · `reviews` (تطبيق الدليل العام للعملاء — تصفح واتصال بدون تسجيل دخول، ومصادقة اختيارية بالبريد أو Google لإكمال الملف وإضافة/تعديل تقييمات الصنايعية؛ يقرأ الفنيين حصراً من View `public_technicians` والتقييمات العامة من View `public_technician_reviews`).
- **`technician-app/src/features/`** (بورت `3002`): `landing` · `auth` · `onboarding` · `dashboard` (بوابة وتطبيق الصنايعية المستقل؛ صفحة تعريفية عامة `/` بنظام ISR عبر `public_subscription_plans`، المصادقة بجوجل والبريد، إكمال البيانات ورفع البطاقة، لوحة التحكم، إحصائيات التفاعل، وتجديد الاشتراك عبر 4 باقات؛ يرسل إبطال الكاش غير المانع لـ `client-app` عبر `REVALIDATION_SECRET` و `CLIENT_APP_URL` عند تعديل ملف صنايعي ظاهر في الدليل).

### قواعد تنظيم المكونات وحجم الملفات (Modularity & Line Cap)
- **مجلد `components/` إلزامي داخل كل ميزة:** ممنوع وضع أي ملف مكون `.tsx` مباشرة داخل `src/features/<feature>/`. جذر الميزة يحتوي فقط على ملفات اللوجيك والأنواع (`queries.ts`, `actions.ts`, `types.ts`)، بينما كل ملفات الواجهة تُوضع حصراً داخل `src/features/<feature>/components/`.
- **الحد الأقصى لحجم المكون والفصل المنطقي:**
  - الهدف لكل مكون `.tsx` هو 150–250 سطر، والحد الأقصى الصارم هو **300 سطر** (ممنوع نهائياً إنتاج ملفات ضخمة تجمع الجداول والـ Modals والفورمز معاً).
  - يتم الفصل منطقياً حسب المسؤولية: غلاف التبويبات/الحالة (Container)، مكون العرض/الجدول (List/Table)، مكون الفورم أو النافذة المنبثقة (FormModal)، وشريط الفلاتر (Filters) في ملفات مستقلة.
  - لو تكرر جزء واجهة داخل الميزة يُفصل في مكون فرعي خاص به بدلاً من تكرار الكود.

---

## 5. الخطوط الحمراء (Non-Negotiable Rules)

### أ) قواعد Next.js 16+ ونظافة الكود
- **معيار `src/proxy.ts` وعزل الكوكيز:** استخدام `src/proxy.ts` وتصدير دالة `proxy` (ممنوع إنشاء `middleware.ts` متعارض) في `admin-app` و `technician-app` لتحديث الجلسات وحماية المسارات الخاصة (`supabase.auth.getUser()` وليس `getSession()`)، مع استثناء الملفات الثابتة والصور في `matcher` ومنع Redirect Loops على `/login`، واستخدام `signOut({ scope: "local" })` مع كوكي معزول لكل تطبيق (`sb-client-auth`, `sb-admin-auth`, `sb-tech-auth`). وفي `technician-app` يستثني `src/proxy.ts` المسار الجذري `/` (محصور النطاق على `/dashboard/:path*`, `/onboarding/:path*`, `/login`, `/forgot-password`, `/reset-password`, `/auth/:path*`) حتى يبقى `/` صفحة Static/ISR تقرأ من `public_subscription_plans` مع تحويل الجلسة المسجّلة عبر المتصفح، وتُعتمد مسارات المصادقة الستة (`/login`, `/auth/callback`, `/auth/confirm`, `/forgot-password`, `/reset-password`, `/auth/signout`) مع `server-guard.ts` الذي يفرض `is_email_verified()` و `role === 'technician' || role === null` عبر `get_my_account_role()`. أما `client-app` فيستخدم `src/proxy.ts` محصور النطاق (Scoped Matcher) على مسارات الحساب والمصادقة فقط (`/account/:path*`, `/complete-profile`, `/reset-password`, `/login`, `/forgot-password`) لتحديث كوكي `sb-client-auth` وإعادة توجيه غير المسجلين أو غير المؤكد بريدهم مع فرض `Cache-Control: no-store` دون أي استعلامات DB/RPC داخل `proxy.ts`، وبذلك تبقى كافة مسارات الدليل العام خالية تماماً من الـ proxy والكوكيز ومخبأة بالـ ISR، بينما تتولى صفحات الحساب و `requireVerifiedClient()` في `server-guard.ts` فحص الدور والملف الشخصي.
- **حظر تعديل الـ Cookies في Server Components:** ممنوع استدعاء `signOut()` أو أي عملية تعدّل Cookies داخل `layout.tsx` أو `page.tsx`؛ مكانها حصراً في `actions.ts` أو `route.ts`.
- **إدارة حالة الفلاتر والمودالات عبر الرابط (URL State):**
  - التبويبات (`tab`) والفلاتر (`status`, `category`, `area`, `q`, `page`) وحالة المودالات (`modal`, `id`) تُخزَّن في URL `searchParams` كمصدر وحيد للحقيقة بدلاً من `useState` المحلي.
  - القراءة الأولية تتم في `page.tsx` عبر `await searchParams` (معيار Next.js 16+) وتُمرر كـ initial props لمنع أي وميض أو تغير في التصميم عند الـ Refresh.
  - عند تحديث الفلاتر أو التبويبات نستخدم `router.replace(..., { scroll: false })` أو `<Link scroll={false}>` مع الحفاظ على باقي الـ params.
  - عند فتح أي مودال (`modal=add` أو `modal=edit&id=...`) نستخدم `router.push(..., { scroll: false })` (مع الحفاظ على الفلاتر النشطة) حتى يغلق زر Back في المتصفح المودال طبيعياً؛ وعند إغلاقه (الضغط خارج المودال، `Esc`، زر الإغلاق، أو بعد نجاح الحفظ) يُحذف `modal` و `id` فقط عبر `router.replace(..., { scroll: false })`.
  - ربط `Dialog` (Radix / shadcn) مباشرة عبر `open={isOpenFromUrl}` و `onOpenChange={(open) => !open && closeModal()}`، مع تغليف أي Client Component يستخدم `useSearchParams()` داخل `<Suspense>`.
- **لا كود وهمي ولا إضافات عشوائية:** ممنوع اختراع قيم fallback مزيفة (مثل إيميلات وهمية)، أو إضافة exports غير مطلوبة (مثل `export const instant = false`)، أو كلاسات CSS غير مبررة (مثل `overflow-y-auto` على `<main>` بما يكسر العناصر الـ `sticky`).
- **الالتزام بالنطاق:** ممنوع إضافة أي ميزة من `Out of Scope` في `docs/SPEC.md`.

### ب) الأمان والبيانات
- **صلاحية الأدمن الموحدة:** التحقق من الأدمن يتم حصراً عبر `supabase.rpc('is_admin')` وليس بالاستعلام المباشر على جدول `admin_users`. ويُدار حظر وتطهير حسابات العملاء في `admin-app` عبر `client_profiles` و `technician_reviews` بصلاحيات `is_admin()` دون استخدام `SUPABASE_SERVICE_ROLE_KEY`.
- **عزل الدليل العام والتقييمات وشارة `is_verified`:** صفحات العميل العامة (`/`, `/categories`, `/technicians/[id]`, `/search`) تقرأ بيانات الصنايعية حصرياً من View `public_technicians` (ممنوع قراءة جدول `technicians` مباشرة)، وتقرأ التقييمات المنشورة حصرياً من View `public_technician_reviews` (ممنوع كشف `client_profiles.email` أو `phone` للعامة)، بحدود استعلام مقيدة وترتيب حتمي ثابت. تُعرض شارة `"موثق"` (`ShieldCheck`) حصراً عند `is_verified === true` (المقفل ضد تعديل الصنايعي في `protect_technician_fields()` والمُدار يدوياً من الأدمن عبر `admin_set_technician_verified`), بينما القبول العام (`verification_status = 'approved'`) يُعرّف كـ `"حساب معتمد"`.
- **الحذف النهائي وإيقاف/إلغاء الاشتراك:** يُسمح بحذف أي سجل صنايعي (سواء مضاف إدارياً أو مسجل ذاتياً) عند الحاجة عبر `admin_delete_technician` مع تنظيف كافة ملفاته في Storage (`avatars`، `id-cards`، `receipts`) وإبطال كاش الدليل العام، بينما يُستخدم الإيقاف الإداري (`is_active = false`) لمنع الحساب من الظهور أو تجديد الاشتراك، ويُستخدم `admin_cancel_technician_subscription` لإلغاء الاشتراك النشط يدوياً مع بقاء إمكانية التجديد لاحقاً.
- **حماية ملفات العملاء والتقييمات والفصل الصارم للأدوار (`1 Account = 1 Role`):** لا يُنشأ سجل `client_profiles` عبر Trigger على `auth.users` (لتفادي خلط الصنايعية والأدمن بالعملاء)، بل من داخل `client-app` فقط وبفصل صارم للأدوار الثلاثة (`admin_users` != `technicians` != `client_profiles`). يُفحص `get_my_account_role()` ويُمنع تسجيل أو دخول أي حساب إداري أو صنايعي داخل `client-app` (أو عميل/إداري داخل `technician-app`) عبر RLS ودوال الحارس، مع منع التقييمات الذاتية (`t.user_id = auth.uid()`), وحظر تعديل `is_banned`/`is_deleted` أو `status` من غير الأدمن عبر `BEFORE UPDATE` Triggers.
- **حماية الملفات الحساسة وحدود الـ Storage:** مخزنا `id-cards` (`500KB`) و `receipts` (`750KB`) خاصان؛ يُعرضان فقط عبر `Signed URLs` مؤقتة من `src/lib/storage.ts`، ومخزن `avatars` محدود بـ `500KB`، مع سياسات `DELETE` مقيدة بالملفات غير المرتبطة حالياً بالجدول المعني.
- **رفع الصور المضغوطة:** تُضغط صور الكاميرا على المتصفح لأقل من `400KB` (مع رفض صيغ HEIC/HEIF) ثم تُمرر الصورة المضغوطة فقط عبر Server Action (مثل `uploadAdminAvatarAction` أو رفع البطاقة والإيصال في `technician-app`) ليتولى السيرفر رفعها بأمان إلى Supabase Storage (ممنوع نهائياً إرسال ملفات الصور الخام غير المضغوطة عبر Server Actions).
- **تخزين `avatar_url`:** يُخزَّن كـ path نسبي (`{user_id}/avatar.jpg`) ويُبنى رابطه عبر `buildAvatarUrl()` في `src/lib/storage.ts`، مع ضبط `images.remotePatterns` في `next.config.ts` لدومين Supabase.
- **منع التكرار والازدواجية:**
  - طلبات الإيصالات المعلقة محمية بـ `idx_one_pending_per_technician` في DB + إخفاء/تعطيل فورم الرفع في UI عند وجود طلب `pending`.
  - قبول البطاقة يتم عبر `rpc('approve_technician')` (التسجيل ومراجعة البطاقة مجانيان بدون فترة تجريبية تلقائية، ويبقى `subscription_ends_at = NULL` حتى تفعيل الاشتراك المدفوع لإحدى الباقات `1m / 3m / 6m / 1y` عبر رفع الإيصال أو واتساب الإدارة للظهور في الدليل).
  - قبول طلبات الاشتراك يدعم الباقات الأربع (`1m / 3m / 6m / 1y` — `30 / 90 / 180 / 365` يوماً) عبر لقطة `plan_code` و `requested_days` و `expected_amount_egp` مع إلزامية `admin_note` عند تعديل عدد الأيام يدوياً في `approve_subscription_request`.
  - إظهار تحذير في الأدمن عند وجود طلب إيصال `pending` أثناء محاولة التمديد اليدوي.
- **التوجيه بعد الدخول في بوابة الصنايعية (`technician-app`):** `src/proxy.ts` يتولى تحديث الجلسة وحماية المسارات الخاصة (`/dashboard` و `/onboarding`) فقط، بينما فحص وجود سجل الصنايعي في جدول `technicians` والتوجيه بين `/onboarding` و `/dashboard` يتم داخل مسار `/auth/callback/route.ts` و `/auth/confirm/route.ts` وداخل Server Components.
- **تطهير الهواتف:** تحويل الأرقام العربية وحذف الصفر البادئ تلقائياً لبناء روابط واتساب صحيحة (`https://wa.me/201xxxxxxxxx`).

### ج) قواعد الكاش وإعادة التحقق (Caching & Revalidation Rules)
- **العزل الحبيبي الصارم (Granular Isolation):** بروفايلات الفنيين مربوطة بـ `technician:<id>` وقوائم المهن بـ `category:<slug>`. يُمنع إبطال `taxonomy:areas` في أي تعديل يخص فنياً واحداً، كما يُمنع إبطال `taxonomy:categories` عند تعديل `is_verified` أو تعديل بيانات فني ظاهر أو إضافة/تعديل/إخفاء تقييم؛ حيث يقتصر إبطال `taxonomy:categories` على تغيير التصنيفات أو الإجراءات التي تغيّر ظهور الفني وعدد الفنيين في المهن (`approve_technician`, `is_active`, تمديد/تجديد اشتراك، أو حذف سجل غير مُطالب كان ظاهراً `was_publicly_visible = true`). أما تبديل `is_verified` أو تعديل الملف من `technician-app` أو تعديل التقييمات فيبطل فقط `technician:<id>` (فوري `{ expire: 0 }`) و `category:<slug>` و `home:featured` (`"max"` SWR، ما يشمل كاش `SearchModal` في `fetchSearchModalData`).
- **أمان بوابة الـ Webhook (`/api/revalidate`):** حظر تام لأي كلمة سر افتراضية (Hardcoded Fallback Secret). تطبيق مبدأ Fail-Closed (إذا لم يتوفر `REVALIDATION_SECRET` في البيئة يُرفض الطلب فوراً برمز 500)، واستخدام المقارنة ذات الوقت الثابت `crypto.timingSafeEqual` بعد مطابقة أطوال الـ Buffers لمنع هجمات التوقيت (Timing Attacks)، ووضع سقف صارم لمصفوفة الوسوم (30 وسماً كحد أقصى في الطلب الواحد)، مع فك تشفير الوسوم بـ `decodeURIComponent` لدعم الـ Slugs العربية والتأكد من مطابقة النمط للـ Whitelist.
- **عمليات الإبطال غير المانعة في الإدارة وبوابة الصنايعية (`revalidateClientTags`):** استدعاءات إبطال الكاش من `admin-app` و `technician-app` (عبر `REVALIDATION_SECRET` و `CLIENT_APP_URL` عند تعديل بيانات فني ظاهر في الدليل) يجب أن تكون غير مانعة (Non-blocking) ومحصنة بالكامل بمهلة زمنية قصيرة (Timeout 3s) وكتلة `try/catch` صامتة، بحيث لا تعطل أو تؤخر استجابة الـ Server Actions نهائياً حتى في حال انقطاع الشبكة أو تعطل خادم الدليل العام مؤقتاً.
- **شمولية الإبطال الإداري:** أي إجراء إداري يُغير حالة ظهور الفني (اعتماد الحساب `approve_technician`، الرفض، الحظر/إلغاء التنشيط، تمديد الاشتراك، حذف سجل غير مُطالب ظاهر) أو تبديل `is_verified` أو إخفاء/حذف تقييم أو حظر/تطهير مستخدم يجب أن يبطل حزمة الوسوم المتأثرة بدقة (`technician:<id>` و `category:<slug>` و `home:featured`، مع تمرير `{ includeCategoriesTaxonomy: false }` عند عدم تغير عدد الفنيين الظاهرين).

### د) التصميم والثيم والـ RTL والروابط الخارجية (`docs/DESIGN.md`)
- **مكونات `shadcn/ui` و `Radix UI`:** تُبنى طبقة المكونات المشتركة داخل `src/components/ui/` بالاعتماد على بريمتيفز `@radix-ui/*` الخالية من الأنماط (نمط `shadcn/ui`)، مع تنسيقها حصراً بـ Semantic Tokens وتطبيق الخصائص المنطقية للـ RTL (مثل القوائم المنسدلة عبر Portal في `Select.tsx` لمنع اقتصاصها داخل النوافذ المنبثقة)، ويُعمم نفس الإعداد على `client-app` و `technician-app`.
- **Semantic Tokens فقط:** استخدام متغيرات `globals.css` حصراً (`bg-background`, `bg-card`, `bg-accent`, `text-on-accent`, `bg-action`, ...). ممنوع تماماً ألوان Tailwind الخام (`bg-white`, `bg-black`, `text-gray-*`, `border-slate-*`) وممنوع كتابة كلاسات `dark:` يدوياً (يُستثنى حصراً استخدام `bg-black/60` و `bg-black/75` لطبقات التعتيم الخلفية Backdrop Overlays في الـ Modals و الـ Drawers فقط).
- **تفكيك المكونات وحجم الملفات:** في الميزات القادمة، يجب تنظيم المكونات داخل مجلد `components/` لكل ميزة، وفصل الجداول عن الـ Modals والنماذج لضمان ألا تتجاوز الملفات ~250–300 سطر.
- **العربية والاتجاه:** `lang="ar" dir="rtl"` وخط `Cairo` في التطبيقات الثلاثة، كل النصوص الظاهرة للمستخدم عربية بسيطة، وأرقام الهواتف والإيميلات بـ `dir="ltr"`.
- **قواعد الروابط الخارجية وحقوق المطور:**
  - أي رابط خارجي يُفتح في نافذة جديدة (`target="_blank"`) يجب تزويده بـ `rel="noopener noreferrer"` لأمان المتصفح وحماية الأداء.
  - تعريف بيانات المطور مركزياً في `src/lib/constants.ts` بـ `UPPER_SNAKE_CASE` وبروتوكول صريح (`DEVELOPER_NAME` و `DEVELOPER_WEBSITE_URL = "https://..."`).
  - عزل النصوص والأسماء الإنجليزية في بيئة الـ RTL بـ `<span dir="ltr">`.

---

## 6. قواعد Git — Monorepo
- **Git واحد في الجذر فقط:** مستودع واحد داخل `daleel-al-sanay3ya/`. ممنوع وجود أي مجلد `.git` داخل `admin-app/` أو `client-app/` أو `technician-app/` (استخدم `--disable-git` عند الإنشاء).
- **حماية الأسرار:** ممنوع تماماً تتبّع أو عمل commit لملفات `.env` أو `.env.local` (لا تستخدم `git add -f`).
- **تنسيق رسائل الـ Commit:**
  - `feat(admin):` / `fix(admin):` — خاص بـ `admin-app`
  - `feat(client):` / `fix(client):` — خاص بـ `client-app`
  - `feat(technician):` / `fix(technician):` — خاص بـ `technician-app`
  - `feat(db):` / `fix(db):` — خاص بـ `supabase/`
  - `chore:` — توثيق، إعدادات، بنية مجلدات

---

## 7. بوابة الفحص الإلزامية قبل التسليم (Pre-Delivery Gate)
لا يجوز للـ Orchestrator تسليم أي مهمة للمستخدم قبل التحقق الفعلي من البنود التالية:
- [ ] نجاح `npx tsc --noEmit` و `npm run build` داخل التطبيق المستهدف بدون أخطاء.
- [ ] عدم وجود أي استيراد لـ `@/lib/supabase/*` أو `.from()` أو `.rpc()` داخل `src/app/` (عدا `route.ts`) أو `components/`.
- [ ] عدم وجود أي `SELECT *` في أي ملف استعلام على الإطلاق، وكتابة أسماء الأعمدة الصريحة حصراً.
- [ ] كافة استعلامات الدليل العام في `client-app` (ومسار `POST /api/track`) تستخدم `@/lib/supabase/public` (`createPublicClient` أو `publicClient`) ومغلفة بـ `cachedQuery` مع وسوم `CACHE_TAGS` (عدا `/api/track` والبحث النصي الحر)، دون أي استدعاء لـ `cookies()` أو `headers()` (للجلسات) أو `server.ts` في `layout.tsx` أو مسارات التصفح العامة.
- [ ] عدم وجود أي كلمات سر افتراضية (Hardcoded Fallbacks) في مسارات إعادة التحقق أو التتبع أو الأمان (`REVALIDATION_SECRET`, `TRACKING_SECRET`)، وتطبيق مبدأ Fail-Closed ومقارنة `crypto.timingSafeEqual` وفحص `Origin` في `/api/track`.
- [ ] عدم وجود `signOut()` أو تعديل Cookies داخل أي Server Component.
- [ ] عدم وجود أي ألوان Tailwind خام أو كلاسات `dark:` يدوية في الملفات المعدّلة.
- [ ] جميع مكونات الواجهة موجودة داخل `src/features/<feature>/components/`، ولا يتجاوز أي ملف مكون 300 سطر، مع فصل الجداول والـ Modals والفورمز منطقياً.
- [ ] التحقق من الأدمن عبر `rpc('is_admin')` فقط، وقراءة الدليل العام في `client-app` عبر `public_technicians` و `public_technician_reviews` فقط.
- [ ] عدم وجود ملفات `.env.local` في `git status` وعدم وجود أي مجلد `.git` داخلي في أي من التطبيقات الثلاثة.