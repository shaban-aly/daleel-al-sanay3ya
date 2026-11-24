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
| `src/app/**/route.ts` | نقاط استقبال مثل `/auth/callback` و `/api/revalidate` | مسموح عبر `server.ts` |
| `src/features/<feature>/queries.ts` | قراءة البيانات والتحقق من الصلاحيات (Server-side) | مسموح عبر `server.ts` أو `public.ts` |
| `src/features/<feature>/actions.ts` | الكتابة، الـ RPCs، والتحقق (`"use server"`) | مسموح عبر `server.ts` |
| `src/features/<feature>/components/` | واجهات الميزة (تستقبل `props` وتنادي `actions.ts`) | **ممنوع نهائياً** |
| `src/components/ui/` و `layout/` | مكونات شكلية صمّاء وقابلة لإعادة الاستخدام | **ممنوع نهائياً** |
| `src/lib/supabase/client.ts`, `server.ts` | تهيئة عملاء Supabase للجلسات والمصادقة | البنية التحتية |
| `src/lib/supabase/public.ts` | تهيئة عميل Supabase العام وعديم الحالة (`createPublicClient`) لـ `client-app` | البنية التحتية (عام فقط) |
| `src/lib/cache/` | محرك وسوم الكاش (`CACHE_TAGS`) ومغلف `cachedQuery` لإدارة كاش ISR | لا ينطبق |
| `src/lib/storage.ts` | رفع الصور، ضغطها، `Signed URLs`، و `buildAvatarUrl()` | مسموح (Storage فقط) |
| `src/lib/constants.ts` | بيانات الإدارة المركزية (`getAdminContact()`، بيانات الدفع، حقوق المطور) | لا ينطبق |
| `src/lib/utils.ts` | دوال مساعدة (توحيد أرقام الهواتف، التواريخ، ألوان المهن) | لا ينطبق |

### قواعد الاستعلامات والكاش في الدليل العام (`client-app`)
- **عميل عام عديم الحالة (Stateless):** إلزامية استخدام `createPublicClient` أو `publicClient` المستورد من `@/lib/supabase/public` في كافة استعلامات `client-app`، مع الحظر التام لاستدعاء `cookies()` أو `headers()` داخل مسارات أو استعلامات الدليل العام لضمان كاش ISR وتوليد ساكن فائق السرعة.
- **التغليف الموحد بـ `cachedQuery`:** إلزامية تغليف كافة دوال القراءة في `queries.ts` بمغلف `cachedQuery` مع تمرير الوسوم المناسبة من `CACHE_TAGS` وتعيين `revalidate: 86400` كصمام أمان زمني.
- **الحظر الصارم لـ `SELECT *`:** يُمنع منعاً باتاً كتابة `select('*')` في كافة الاستعلامات والميزات عبر التطبيقات الثلاثة؛ يجب كتابة أسماء الأعمدة الصريحة حصراً (مثل `select('id, full_name, slug, ...')`) لتقليل حجم الذاكرة وحزم الشبكة المنقولة.

### الميزات المعتمدة لكل تطبيق
- **`admin-app/src/features/`** (بورت `3001`): `auth` · `overview` · `taxonomy` · `technicians` · `subscriptions`
- **`client-app/src/features/`** (بورت `3000`): `home` · `categories` · `technicians` (تطبيق الدليل العام للعملاء فقط — **بدون أي Auth أو تسجيل دخول أو حسابات نهائياً**؛ يقرأ حصراً من View `public_technicians`).
- **`technician-app/src/features/`** (بورت `3002`): `auth` · `onboarding` · `dashboard` (بوابة وتطبيق الصنايعية المستقل؛ المصادقة بجوجل والبريد، إكمال البيانات ورفع البطاقة، ولوحة التحكم وتجديد الاشتراك).

### قواعد تنظيم المكونات وحجم الملفات (Modularity & Line Cap)
- **مجلد `components/` إلزامي داخل كل ميزة:** ممنوع وضع أي ملف مكون `.tsx` مباشرة داخل `src/features/<feature>/`. جذر الميزة يحتوي فقط على ملفات اللوجيك والأنواع (`queries.ts`, `actions.ts`, `types.ts`)، بينما كل ملفات الواجهة تُوضع حصراً داخل `src/features/<feature>/components/`.
- **الحد الأقصى لحجم المكون والفصل المنطقي:**
  - الهدف لكل مكون `.tsx` هو 150–250 سطر، والحد الأقصى الصارم هو **300 سطر** (ممنوع نهائياً إنتاج ملفات ضخمة تجمع الجداول والـ Modals والفورمز معاً).
  - يتم الفصل منطقياً حسب المسؤولية: غلاف التبويبات/الحالة (Container)، مكون العرض/الجدول (List/Table)، مكون الفورم أو النافذة المنبثقة (FormModal)، وشريط الفلاتر (Filters) في ملفات مستقلة.
  - لو تكرر جزء واجهة داخل الميزة يُفصل في مكون فرعي خاص به بدلاً من تكرار الكود.

---

## 5. الخطوط الحمراء (Non-Negotiable Rules)

### أ) قواعد Next.js 16+ ونظافة الكود
- **معيار `src/proxy.ts`:** استخدام `src/proxy.ts` وتصدير دالة `proxy` (ممنوع إنشاء `middleware.ts` متعارض) في `admin-app` و `technician-app` لتحديث الجلسات وحماية المسارات الخاصة (`supabase.auth.getUser()` وليس `getSession()`)، مع استثناء الملفات الثابتة والصور في `matcher` ومنع Redirect Loops على `/login`. أما `client-app` فهو عام بالكامل للزوار والعملاء بدون تسجيل دخول أو جلسات مستخدمين، ولا يحتاج لحماية مسارات، بل يعتمد على كاش سريع وصفحات عامة خفيفة.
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
- **صلاحية الأدمن الموحدة:** التحقق من الأدمن يتم حصراً عبر `supabase.rpc('is_admin')` وليس بالاستعلام المباشر على جدول `admin_users`.
- **عزل الدليل العام:** صفحات العميل العامة (`/`, `/technicians/[id]`) تقرأ حصرياً من View `public_technicians` (ممنوع قراءة جدول `technicians` مباشرة)، مع `LIMIT 20` وترتيب ثابت `ORDER BY created_at DESC`.
- **حماية الملفات الحساسة:** مخزنا `id-cards` و `receipts` خاصان؛ يُعرضان فقط عبر `Signed URLs` مؤقتة من `src/lib/storage.ts`.
- **رفع الصور المضغوطة:** تُضغط صور الكاميرا على المتصفح لأقل من 400KB ثم تُمرر الصورة المضغوطة فقط عبر Server Action (`uploadAdminAvatarAction`) ليتولى السيرفر رفعها بأمان وبصلاحية الأدمن الكاملة إلى Supabase Storage (ممنوع نهائياً إرسال ملفات الصور الخام غير المضغوطة عبر Server Actions).
- **تخزين `avatar_url`:** يُخزَّن كـ path نسبي (`{user_id}/avatar.jpg`) ويُبنى رابطه عبر `buildAvatarUrl()` في `src/lib/storage.ts`، مع ضبط `images.remotePatterns` في `next.config.ts` لدومين Supabase.
- **منع التكرار والازدواجية:**
  - طلبات الإيصالات المعلقة محمية بـ `idx_one_pending_per_technician` في DB + إخفاء/تعطيل فورم الرفع في UI عند وجود طلب `pending`.
  - قبول البطاقة لأول مرة يتم عبر `rpc('approve_technician')` (فترة تجريبية 30 يوماً أول مرة فقط ذرياً).
  - إظهار تحذير في الأدمن عند وجود طلب إيصال `pending` أثناء محاولة التمديد اليدوي.
- **التوجيه بعد الدخول في بوابة الصنايعية (`technician-app`):** `src/proxy.ts` يتولى تحديث الجلسة وحماية المسارات الخاصة (`/dashboard` و `/onboarding`) فقط، بينما فحص وجود سجل الصنايعي في جدول `technicians` والتوجيه بين `/onboarding` و `/dashboard` يتم داخل مسار `/auth/callback/route.ts` وداخل Server Components.
- **تطهير الهواتف:** تحويل الأرقام العربية وحذف الصفر البادئ تلقائياً لبناء روابط واتساب صحيحة (`https://wa.me/201xxxxxxxxx`).

### ج) قواعد الكاش وإعادة التحقق (Caching & Revalidation Rules)
- **العزل الحبيبي الصارم (Granular Isolation):** بروفايلات الفنيين مربوطة بـ `technician:<id>` وقوائم المهن بـ `category:<slug>`. لا يجوز إبطال وسوم عامة عند تغيير يخص فني واحد؛ بل تُبطل الوسوم الدقيقة والمتأثرة فقط لمنع إفراغ الكاش عشوائياً.
- **أمان بوابة الـ Webhook (`/api/revalidate`):** حظر تام لأي كلمة سر افتراضية (Hardcoded Fallback Secret). تطبيق مبدأ Fail-Closed (إذا لم يتوفر `REVALIDATION_SECRET` في البيئة يُرفض الطلب فوراً برمز 500)، واستخدام المقارنة ذات الوقت الثابت `crypto.timingSafeEqual` بعد مطابقة أطوال الـ Buffers لمنع هجمات التوقيت (Timing Attacks)، ووضع سقف صارم لمصفوفة الوسوم (30 وسماً كحد أقصى في الطلب الواحد)، مع فك تشفير الوسوم بـ `decodeURIComponent` لدعم الـ Slugs العربية والتأكد من مطابقة النمط للـ Whitelist.
- **عمليات الإبطال غير المانعة في الإدارة (`revalidateClientTags`):** استدعاءات إبطال الكاش من `admin-app` يجب أن تكون غير مانعة (Non-blocking) ومحصنة بالكامل بمهلة زمنية قصيرة (Timeout 3s) وكتلة `try/catch` صامتة، بحيث لا تعطل أو تؤخر استجابة الـ Server Actions لمدير النظام نهائياً حتى في حال انقطاع الشبكة أو تعطل خادم الدليل العام مؤقتاً.
- **شمولية الإبطال الإداري:** أي إجراء إداري يُغير حالة ظهور الفني (اعتماد الحساب `approve_technician`، الرفض، الحظر/إلغاء التنشيط، أو تمديد الاشتراك) يجب أن يبطل حزمة الوسوم المتأثرة بدقة (`home:featured`, `taxonomy:categories`, `technician:<id>`, `category:<slug>`).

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
- [ ] كافة استعلامات `client-app` تستخدم `@/lib/supabase/public` (`createPublicClient` أو `publicClient`) ومغلفة بـ `cachedQuery` مع وسوم `CACHE_TAGS`، دون أي استدعاء لـ `cookies()` أو `headers()`.
- [ ] عدم وجود أي كلمات سر افتراضية (Hardcoded Fallbacks) في مسارات إعادة التحقق أو الأمان، وتطبيق مبدأ Fail-Closed ومقارنة `crypto.timingSafeEqual`.
- [ ] عدم وجود `signOut()` أو تعديل Cookies داخل أي Server Component.
- [ ] عدم وجود أي ألوان Tailwind خام أو كلاسات `dark:` يدوية في الملفات المعدّلة.
- [ ] جميع مكونات الواجهة موجودة داخل `src/features/<feature>/components/`، ولا يتجاوز أي ملف مكون 300 سطر، مع فصل الجداول والـ Modals والفورمز منطقياً.
- [ ] التحقق من الأدمن عبر `rpc('is_admin')` فقط، وقراءة الدليل العام في `client-app` عبر `public_technicians` فقط.
- [ ] عدم وجود ملفات `.env.local` في `git status` وعدم وجود أي مجلد `.git` داخلي في أي من التطبيقات الثلاثة.