# دليل الصنايعية (Daleel Al-Sanay3ya) — Technical Design Document

*   **Author:** Shaban Aly
*   **Status:** Draft (v2 Growth, SEO/PWA, Client Auth & Reviews)
*   **Date:** 2026-11-25

--------------------------------------------------------------------------------

## Overview

منصة دليل محلي رقمي تربط العميل بالصنايعي مباشرة عبر الاتصال الهاتفي (`tel:`) أو محادثات واتساب الفورية (`wa.me/`)، بنظام اشتراك شهري مسبق الدفع للصنايعي وتوثيق صارم للهوية الشخصية عبر فحص صورة البطاقة الشخصية (الوجه الأمامي فقط).

تم تصميم النظام بهندسة Monorepo بمستودع Git موحد يضم 3 تطبيقات مستقلة وبنية قاعدة البيانات:
1. `admin-app` (Port 3001): تطبيق Next.js مستقل للوحة الإدارة (تحكم بالمهن والمناطق، مراجعة وتوثيق البطاقات، وتأكيد الإيصالات والاشتراكات، وإضافة صنايعي إدارياً، وصندوق رسائل التواصل، وإدارة المستخدمين المسجلين والإشراف على التقييمات).
2. `client-app` (Port 3000): تطبيق Next.js (Mobile-First) موجه للعملاء — تصفح وبحث وتواصل مباشر بدون إجبار على التسجيل، مزود بفهرسة `SEO` وتثبيت `PWA`، مع مصادقة اختيارية للعملاء (البريد الإلكتروني أو Google) لإكمال ملفهم الشخصي وإضافة/تعديل تقييمات الصنايعية، بينما تظل قراءة الدليل العام معتمدة على View `public_technicians`.
3. `technician-app` (Port 3002): تطبيق Next.js (Mobile-First) مستقل لبوابة الصنايعية — تسجيل الدخول (Google/Email)، إكمال البيانات وتصوير البطاقة، ولوحة متابعة وتجديد الاشتراك وتعديل البيانات.
4. `supabase/`: البنية التحتية لقاعدة البيانات، سياسات الأمان (RLS)، الدوال البرمجية (RPCs)، ومخازن الملفات (Storage Buckets).

### Architectural Conventions & Glossary
*   **RLS (Row Level Security):** سياسات أمان مشددة على مستوى محرك قاعدة بيانات PostgreSQL في Supabase لتقييد القراءة والكتابة بناءً على هوية المستخدم (`auth.uid()`).
*   **SECURITY DEFINER:** خاصية أمنية في دوال و views قاعدة البيانات تجعلها تُنفّذ بصلاحيات المالك (Schema Owner) بدلاً من المستخدم الحالي، مما يتيح للعميل العام قراءة بيانات الدليل المفلترة دون الحاجة لمنحه صلاحيات وصول مباشرة للجداول الحساسة.
*   **RPC (Remote Procedure Calls):** دوال مخزنة (Stored Functions) داخل قاعدة البيانات تُستدعى ذرياً لتنفيذ عمليات معقدة (مثل تمديد الاشتراكات واعتماد الإيصالات) بصلاحيات `SECURITY DEFINER`.
*   **Signed URLs:** روابط مشفرة مؤقتة ومحددة بوقت صلاحية من Supabase Storage لعرض الصور الحساسة من المخازن الخاصة (`id-cards` و `receipts`) للأدمن وصاحب الحساب فقط.
*   **Security Invariant (Admin App):** يطبق `admin-app` حماية صارمة على مستوى `src/proxy.ts` ومكون الـ Root Layout للتأكد من وجود معرف المستخدم في جدول `admin_users` عبر دالة `is_admin()`؛ وإذا فشل التحقق يتم إنهاء الجلسة محلياً (`signOut({ scope: 'local' })`) وإعادة التوجيه لصفحة تسجيل الدخول.

--------------------------------------------------------------------------------

## The Problem

يعاني العملاء في المناطق والمحافظات من صعوبة العثور على صنايعية موثوقين ومتاحين في منطقتهم الجغرافية دون وسيط يفرض عمولات أو يعقد تجربة التواصل. في المقابل، يحتاج الحرفيون والصنايعيون إلى منصة وصول محلية بسيطة بدون تعقيدات تقنية تمنحهم اتصالات وطلبات مباشرة على أرقام هواتفهم وواتساب دون اقتطاع عمولة من أتعابهم.

بالإضافة إلى ذلك، فإن بوابات الدفع الإلكتروني التقليدية تفرض عوائق تسجيل ورسوماً مرتفعة لا تناسب طبيعة الحرفيين في مصر؛ لذا يعتمد الحل على التحويلات النقدية الشعبية الشائعة عبر محافظ الهواتف المحمولة والشبكة القومية للمدفوعات اللحظية (فودافون كاش وإنستاباي) مع آلية تدقيق إدارية آمنة ومحكمة.

--------------------------------------------------------------------------------

## Goals

*   **دليل عام فائق السرعة وخالٍ من الاحتكاك (Zero-Barrier Client Directory):** إتاحة تصفح وفلترة الصنايعية بحسب المهنة والمنطقة مع إمكانية الاتصال المباشر (`tel:`) أو فتح محادثة واتساب (`wa.me/201...`) بنقرة واحدة، دون إلزام العميل بإنشاء حساب أو تسجيل دخول. يتم تقييد الاستعلامات بحد أقصى محكم (مثل `limit = 6` في الرئيسية، و `limit = 100` في القوائم والبحث مع ترقيم `<Pagination PAGE_SIZE={12}>`) وترتيب حتمي ثابت (`ORDER BY created_at DESC, id DESC`).
*   **عزل أمني صارم لبيانات العميل والدليل (Read Isolation):** حصر قراءة الدليل العام حصرياً من الـ View الآمن `public_technicians` الذي يعمل بسياق المالك (`security_invoker = false`)، لمنع تسريب مسارات البطاقات الشخصية (`id_card_path`) وحجب الحسابات غير الموثقة أو منتهية الاشتراك بشكل مطلق.
*   **تسجيل مبسط وتفعيل مجاني أولي (Streamlined Onboarding & Initial Trial):** توفير تسجيل دخول بضغطة زر عبر Google Sign-In أو البريد الإلكتروني، يليه نموذج إكمال بيانات من صفحة واحدة يدعم التقاط صورة وجه البطاقة مباشرة عبر كاميرا الموبايل مع ضغطها في المتصفح. وعند اعتماد البطاقة من الأدمن، يحصل الصنايعي على **فترة تجريبية مجانية أولى لمدة 30 يوماً تلقائياً** لتبسيط البدء دون عوائق دفع فورية.
*   **لوحة تحكم إدارية متكاملة (`admin-app`):** تمكين الإدارة من إدارة تصنيفات المهن والمناطق، ومراجعة صور البطاقات وإيصالات الدفع عبر روابط مؤقتة مشفرة (Signed URLs)، مع تمديد الاشتراكات تلقائياً عبر دوال قاعدة البيانات المعتمدة (RPCs) ومنع التمديد المزدوج برمجياً.
*   **معمارية برمجية قياسية (Feature-Based Architecture):** فصل صارم بين مكونات الواجهة الصماء (`src/components/ui/`) ومنطق الأعمال والبيانات (`queries.ts`, `actions.ts`, `storage.ts`) داخل مجلدات الميزات (`src/features/<feature>/`)، مع منع استدعاء عميل Supabase من داخل مكونات العرض.
*   **تحسين محركات البحث (`SEO`) وتثبيت التطبيق (`PWA`) في `client-app`:** توفير `sitemap.ts`, `robots.txt`, `metadataBase`, روابط `canonical`, وبيانات `Schema.org JSON-LD`؛ وتفعيل `manifest.ts` و `sw.js` مقيد النطاق مع موجه تثبيت خفيف لـ Android و iOS دون تخزين صفحات الصنايعية الديناميكية أو طلبات `POST` في كاش المتصفح.
*   **دخول العملاء الاختياري، إكمال البيانات، وتقييم الصنايعية (المرحلة النهائية v2):** إتاحة تسجيل دخول العميل بالبريد الإلكتروني وكلمة المرور أو عبر Google، متبوعاً بخطوة إكمال بيانات سريعة (مراجعة/تعديل الاسم + إدخال رقم الهاتف اختيارياً)، ثم تمكينه من تقييم الصنايعية (`1..5` نجوم + تعليق) مع الحفاظ على التصفح والاتصال والمفضلة ونموذج التواصل متاحة للزوار بدون تسجيل.
*   **إدارة المستخدمين والتقييمات في `admin-app` وتحديث الدستور:** إضافة صفحة مستقلة لإدارة حسابات العملاء (عرض المسجلين، الحظر/فك الحظر، وحذف الحساب) وصفحة/قسم لإدارة التقييمات، وتحديث [AGENTS.md](file:///e:/My-Projects-New/daleel-al-sanay3ya/AGENTS.md) و [SPEC.md](file:///e:/My-Projects-New/daleel-al-sanay3ya/docs/SPEC.md) لإقرار خروج المنظومة من قيود الـ MVP.

--------------------------------------------------------------------------------

## Non-Goals

*(خارج نطاق المرحلة الحالية v2)*
*   **إجبار الزوار على التسجيل للتصفح:** يظل تصفح المهن والبحث والاتصال والواتساب والمفضلة ونموذج «تواصل معنا» متاحاً بدون حساب.
*   **المحادثات الداخلية (In-App Chat):** التواصل مع الصنايعية يتم حصرياً عبر قنوات الهاتف والواتساب الخارجية.
*   **رفع صور داخل التقييمات أو ردود متسلسلة:** يقتصر التقييم على النجوم (`1–5`) والتعليق النصي.
*   **تخزين بيانات الصنايعية للعمل دون إنترنت (Full Offline Sync):** لا يخزن الـ Service Worker بيانات الصنايعية لتفادي عرض حسابات موقوفة أو منتهية الاشتراك.
*   **بوابات الدفع الإلكتروني التلقائية:** التحويل يدوي بالكامل وتفعيل الاشتراك يتم إدارياً.
*   **تعدد المناطق ورفع ظهر البطاقة:** يقتصر الصنايعي على منطقة عمل واحدة ووجه البطاقة الشخصية فقط.

--------------------------------------------------------------------------------

## Open Questions & Architectural Decisions Log

القرارات المعمارية المعتمدة من المرحلة الأولى (MVP):
*   **Decision 1 (التوجيه بعد الدخول في بوابة الصنايعية):** استخدام `src/proxy.ts` لتحديث الجلسات بكوكي معزول (`sb-tech-auth`) وحماية المسارات الخاصة (`/dashboard` و `/onboarding`) مع فرض `no-store`، بينما تتولى `server-guard.ts` ومجموعة مسارات `src/app/(auth)/` (`/auth/callback`, `/auth/confirm`, `/auth/signout`) التحقق من `is_email_verified()` وفحص `1 Account = 1 Role` عبر `get_my_account_role()` (`RoleConflictCard`) والتوجيه لـ `/onboarding` أو `/dashboard`.
*   **Decision 2 (منع تكرار طلبات الاشتراك المعلقة):** حماية مزدوجة عبر `UNIQUE INDEX` جزئي في قاعدة البيانات (`idx_one_pending_per_technician`) وتعطيل نموذج الرفع في الواجهة (`ReceiptUploadLockNotice`) مع رسالة توضيحية للصنايعي.
*   **Decision 3 (رقم واتساب الإدارة):** في `admin-app` و `technician-app` يُقرأ من متغير البيئة `NEXT_PUBLIC_ADMIN_WHATSAPP` بصيغة دولية بدون علامة `+` (مع ثوابت الإدارة والتحويل `ADMIN_PHONE_NUMBER` و `VODAFONE_CASH_NUMBER` و `INSTAPAY_HANDLE` عبر `getAdminContact()` في `technician-app/src/lib/constants.ts`)، بينما يعرّف `client-app/src/lib/constants.ts` الثوابت المركزية `ADMIN_PHONE_NUMBER` و `ADMIN_WHATSAPP_NUMBER` عبر `getAdminContact()`.
*   **Decision 4 (تخزين صور البروفايل):** تخزين المسار النسبي داخل مخزن `avatars` (`{user_id}/avatar-{uuid}.{ext}` عند التسجيل أو `{user_id}/{uuid}.{ext}` عند التعديل عبر `uploadGeneratedImageWithPrefix`) وبناء الرابط العام في طبقة مساعدة مركزية `src/lib/storage.ts` عبر `buildAvatarUrl()`.
*   **Decision 5 (آلية رفع الصور وتسمية الملفات الفريدة):** 
    1. فحص صيغ `HEIC/HEIF` بالهيدر الثنائي (`Magic Bytes`) ورفضها قبل المعالجة، ثم ضغط الصور الملتقطة بكاميرا الموبايل في المتصفح (`compressImageForUpload` في `src/lib/image-compression.ts` عبر `browser-image-compression`: `maxWidthOrHeight: 1024`, `maxSizeMB: 0.35`, `initialQuality: 0.78`) لتصبح أقل من `400KB`.
    2. اعتماد تسمية فريدة بـ `crypto.randomUUID()` في `src/lib/storage.ts`: `{user_id}/id-card-{uuid}.{ext}` للبطاقات (`id-cards`، حد أقصى `500KB`) و `{user_id}/receipt-{uuid}.{ext}` للإيصالات (`receipts`، حد أقصى `750KB`) و `{user_id}/avatar-{uuid}.{ext}` للصور الشخصية (`avatars`، حد أقصى `500KB`) لضمان عمل شرط `IS DISTINCT FROM` في الـ Trigger تلقائياً عند إعادة الرفع ومنع التصادم.
    3. تمرير الملفات المضغوطة عبر Server Actions (`onboarding/actions.ts`, `profile-actions.ts`, `verification-actions.ts`, `subscription-actions.ts`) التي تستدعي `src/lib/storage.ts` مع فحص `Magic Bytes` على السيرفر (`detectImageMimeFromBytes`) وحذف الملفات المعلقة أو المستبدلة (`deleteUnreferencedStorageObject`).
    4. ضبط `experimental: { serverActions: { bodySizeLimit: '6mb' } }` في `next.config.ts` في `admin-app` و `technician-app` لتجنب أخطاء HTTP 413 (بينما لا يرفع `client-app` صوراً ولا يضع `bodySizeLimit`، ويضبط `allowedDevOrigins` وترويسة `/sw.js`).
*   **Decision 6 (تطهير والتحقق من أرقام الهواتف والواتساب):** اعتماد دوال مركزية في `src/lib/utils.ts` تحول الأرقام المشرقية (`٠-٩`) إلى لاتينية (`0-9`) وتتحقق من صحة الرقم المصري؛ في `technician-app` يُحفظ رقم الموبايل بالصيغة المحلية `01[0125]xxxxxxxx` عبر `sanitizeEgyptianPhone`، بينما يُحفظ رقم الواتساب بالصيغة الدولية الموحدة `201[0125]xxxxxxxx` عبر `sanitizeEgyptianWhatsapp` لبناء روابط `https://wa.me/201xxxxxxxxx` مباشرة.

الأسئلة المفتوحة للمرحلة النهائية v2 *(تُحسم في مرحلة الخطة التقنية)*:
*   **Open Question 1 (عزل مصادقة العميل في `client-app`):** كيفية استضافة جلسة العميل (Email/Google) وإكمال ملفه وتقييماته دون إدخال `cookies()` على مسارات الدليل العام المخبأة بالـ ISR.
*   **Open Question 2 (سياسة نشر التقييمات):** هل يظهر تقييم العميل فوراً (`published`) مع صلاحية الإخفاء/الحذف من الأدمن، أم ينتظر موافقة الأدمن أولاً؟
*   **Open Question 3 (آلية حظر/حذف العميل في `admin-app`):** نطاق تأثير الحظر (`is_banned` في `client_profiles` لمنع التقييمات وتعديل الملف، أو تعطيل حساب `auth.users` عبر Admin API) وكيفية التعامل مع تقييماته السابقة عند الحظر أو الحذف.

--------------------------------------------------------------------------------

## Alternatives Considered

### 1. Unified Single App vs. Dual-App vs. Monorepo 3-App Architecture (`admin-app`, `client-app`, `technician-app`)
*   **Option A (Rejected):** تطبيق Next.js واحد بمسار `/admin` و `/technician`.  
    *Pros:* مستودع وإعدادات حزم وحيدة، سهولة مشاركة المكونات.  
    *Cons:* تسريب كود ومكونات الإدارة والتوثيق إلى حزم عملاء الموبايل، صعوبة عزل الصلاحيات، وزيادة مساحة الهجوم الأمنية.  
    *Reason for Rejection:* رُفض هذا البديل تقنياً لضمان العزل التام بنسبة 100% لكود الإدارة وحمايته من التسريب إلى أجهزة العملاء، وتقليص حجم حزم الموبايل، وفصل بيئات النشر ومفاتيح الوصول.
*   **Option B (Rejected):** نظام تطبيقين يدمج الدليل العام للعميل مع بوابة الصنايعي في `client-app`.  
    *Pros:* تطبيقان فقط بدلاً من ثلاثة.  
    *Cons:* تحميل كود المصادقة (Auth)، ورفع الملفات، ونماذج التوثيق المعقدة داخل تطبيق العميل الزائر؛ مما يثقل الحزمة (Bundle Size) ويزيد تعقيد الـ Middleware ويمنع الكاش الكامل لصفحات الدليل العامة.  
    *Reason for Rejection:* رُفض هذا النموذج لصالح عزل كامل: فالعميل يحتاج دليلاً فائق السرعة وخالياً تماماً من أي Auth (`client-app`)، بينما يحتاج الصنايعي بوابة مستقلة للدخول ورفع المستندات وإدارة حسابه (`technician-app`).
*   **Option C (Selected):** مستودع Monorepo يضم 3 تطبيقات مستقلة (`admin-app` بورت 3001، `client-app` بورت 3000، `technician-app` بورت 3002) تشترك في قاعدة بيانات Supabase ونظام التصميم.

### 2. Rendering & Data Strategy: Stateless ISR Tag Caching vs. Un-cached Dynamic SSR vs. External Redis / Materialized Views
*   **Option A (Rejected):** استعلامات ديناميكية فورية بدون كاش (Pure Dynamic SSR) على كل زيارة.  
    *Pros:* إظهار فوري لأي تعديل دون الحاجة لآلية إبطال كاش.  
    *Cons:* استهلاك هائل للاتصالات بقاعدة البيانات (Connection Pool Exhaustion)، وبطء الاستجابة لزوار شبكات الموبايل (TTFB مرتفع).  
    *Reason for Rejection:* رُفض هذا البديل لمخالفته متطلبات الأداء الفائق وتخفيف الضغط على قاعدة البيانات في الدليل العام.
*   **Option B (Rejected):** طبقة كاش خارجية مستقلة (Redis/Upstash) أو PostgreSQL Materialized Views.  
    *Pros:* سرعة قراءة عالية في الذاكرة أو في الجداول المحسوبة مسبقاً.  
    *Cons:* طبقة Redis تضيف بنية تحتية وتكاليف ونقاط فشل جديدة؛ بينما الـ Materialized Views لا تدعم تقييم الشرط الزمني `subscription_ends_at > now()` لحظياً بدون جدول Refresh دوري وأقفال (Locks).  
    *Reason for Rejection:* رُفض لكونه تعقيداً غير مبرر في هذه المرحلة (YAGNI).
*   **Option C (Selected):** كاش Next.js الحبيبي المعتمد على وسوم ISR في طبقة الاستعلام (`unstable_cache` + `revalidateTag`) مع عميل عام عديم الحالة (`createPublicClient`) يقرأ بيانات الفنيين حصراً من View `public_technicians` (شاملاً `category_slug`) ويستدعي دوال SQL التجميعية (`get_public_category_counts`, `get_category_available_areas`, `get_technician_rating_breakdown`). يتم ضبط مهلة أمان افتراضية 24 ساعة (`revalidate: 86400`) مع إبطال فوري عند التعديلات الإدارية عبر `/api/revalidate` ورمي أخطاء Supabase داخل `cachedQuery` لمنع تسمم الكاش بـ `[]`/`null` (مع `src/app/error.tsx` للاسترداد). نصوص البحث الحرة `?q=` لا تُخزن في `unstable_cache` لتفادي تضخم المفاتيح، وتظل المهلة 24 ساعة قيداً معروفاً لانتهاء الصلاحية الزمني التلقائي (`subscription_ends_at > now()`).

### 3. Automated Payment Gateway (Stripe/Paymob) vs. Manual Transfer Receipts
*   **Option A (Rejected):** بوابات الدفع الإلكتروني التلقائية بالبطاقات البنكية.  
    *Pros:* تمديد آلي دون تدخل بشري.  
    *Cons:* رسوم عمولة مصرفية، عوائق فتح حسابات رسمية للحرفيين، ونفور الحرفيين من إدخال بيانات بطاقاتهم.  
    *Reason for Rejection:* رُفض هذا البديل تماشياً مع وثيقة `SPEC.md` وملاءمة لثقافة الدفع النقدي الشائعة لدى الحرفيين في مصر وتفادي تكاليف بوابات الدفع.
*   **Option B (Selected):** تحويل نقدي يدوي مباشر (فودافون كاش / إنستاباي) يعقبه رفع إشعار التحويل وتأكيد ذري إداري عبر RPC `approve_subscription_request`.

### 4. Search Strategy: Hybrid Client Modal Index + Server Directory Queries vs. Pure DB Search
*   **Option A (Rejected):** الاعتماد الكلي على استعلام قاعدة البيانات مع كل ضغطة حرف في نافذة البحث السريع (`Ctrl+K`).  
    *Pros:* لا يحتاج تحميل فهرس مبدئي للنافذة المنبثقة.  
    *Cons:* تأخير الشبكة مع كل ضغطة حرف وضعف تجربة البحث اللحظي عند تباين الحروف العربية (`أ/إ/آ` و `ة/ه`).  
*   **Option B (Selected):** نموذج هجين يجمع بين: (1) نافذة بحث سريعة (`SearchModal`) تُغذّى عبر `/api/search-data` المغلف بـ `cachedQuery` مع تطبيع الحروف العربية محلياً في `search-engine.ts`، و (2) صفحة بحث شامل (`/search`) تُنفّذ استعلامات خادم مفلترة (`searchPublicTechnicians`) بـ `limit = 100` وترقيم عميل `<Pagination PAGE_SIZE={12}>`.

### 5. Client Auth Isolation in `client-app`: Scoped `proxy.ts` + ClientSessionProvider vs. Global Proxy vs. Bearer API
*   **Option A (Rejected):** تفعيل `proxy.ts` شامل لكل المسارات أو قراءة الجلسة في `layout.tsx` وصفحات الدليل.  
    *Pros:* توفر حالة المستخدم في كل مكونات الخادم مباشرة.  
    *Cons:* استدعاء `cookies()` في التخطيط العام يبطل التوليد الساكن وكاش ISR على جميع مسارات الزوار.  
*   **Option B (Rejected):** مصادقة المتصفح فقط عبر `localStorage` مع مسارات API تستقبل `Bearer Token`.  
    *Pros:* انعدام تام للكوكيز على الخادم.  
    *Cons:* يعقد تدفق PKCE OAuth لـ Google Sign-In ويلغي الاستفادة من Server Actions الآمنة.  
*   **Option C (Selected):** عزل الكوكيز باسم خاص (`sb-client-auth`) مع استبقاء `layout.tsx` ومسارات الدليل العام خالية تماماً من `cookies()`، واستخدام `src/proxy.ts` **بنطاق محصور** (`matcher` على `/account/:path*`, `/complete-profile`, `/reset-password`, `/login`, `/forgot-password` فقط لتحديث الكوكي وإعادة توجيه غير المسجلين/غير المؤكدين مع ترويسات `no-store` ودون أي استعلامات DB/RPC)، مع `ClientSessionProvider` خفيف في المتصفح (بلا اعتماد على `pathname`) وحارس السيرفر الموحد `requireVerifiedClient()` داخل `/auth/*` و `/account` و `/complete-profile` و Server Actions المصادقة والتقييمات.

### 6. Rating Aggregation & Cache Handling: Surgical Tag Revalidation vs. Profile-Only Compute vs. Pre-Moderation
*   **Option A (Rejected):** حساب التقييمات داخل `/technicians/[id]` فقط بدون تخزينها في `public_technicians`.  
    *Pros:* عدم تعديل جدول `technicians` أو إبطال كاش قوائم الدليل.  
    *Cons:* لا تظهر النجوم في كروت الصفحة الرئيسية والبحث والتصنيفات ولا يمكن الفرز بالأعلى تقييماً.  
*   **Option B (Rejected):** تعليق التقييمات بحالة `pending` حتى موافقة الأدمن.  
    *Pros:* رقابة مسبقة قبل أي نشر.  
    *Cons:* تأخير التغذية الراجعة وعبء إداري مستمر على كل تقييم.  
*   **Option C (Selected):** النشر الفوري (`published`) مع مزامنة `avg_rating` و `reviews_count` في `technicians` و `public_technicians` عبر Trigger محمي، وتطبيق **إبطال الكاش الجراحي**: فصل وسوم الإحصائيات والبحث السريع (`taxonomy:categories`, `taxonomy:areas`) عن وسوم الكروت، ثم إبطال `technician:<id>` بـ `{ expire: 0 }` (فوري) وتحديث `category:<slug>` و `home:featured` بـ `"max"` (SWR خلفي) دون المساس بباقي المهن الـ 21.

### 7. Admin Client Control: `client_profiles` Soft-Ban & Soft-Purge vs. `auth.admin.deleteUser` (`SERVICE_ROLE_KEY`)
*   **Option A (Rejected):** استدعاء `auth.admin.deleteUser` بمفتاح `SUPABASE_SERVICE_ROLE_KEY` في `admin-app`.  
    *Pros:* حذف فعلي من `auth.users`.  
    *Cons:* يضطر لإدخال `SUPABASE_SERVICE_ROLE_KEY` في `admin-app`، ويعرض بيانات الصنايعية (`ON DELETE CASCADE`) والإدارة للخطر عند تشابه حساب `auth.users`.  
*   **Option B (Selected):** الحظر وتطهير البيانات (`is_banned = true` / `is_deleted = true`, مسح الهاتف، تعمية الاسم، وحذف التقييمات) على مستوى `client_profiles` و `technician_reviews` عبر سياسات `is_admin()` العادية، مع منع دخول المحذوف أو تقييم المحظور تماماً.

--------------------------------------------------------------------------------

## Risks & Mitigations

| المخاطرة وحالة الفشل | مستوى الخطورة | استراتيجية المعالجة والتفادي (Mitigation) |
|---|---|---|
| **تجاوز حجم صور الكاميرا لحد 5MB:** كاميرات الهواتف الحديثة تنتج صوراً بين 6MB إلى 15MB، مما يسبب رفض الرفع بـ HTTP 413. | عالي | ضغط الصورة في المتصفح عبر HTML Canvas (أقصى بُعد 1600px، جودة 75%) قبل الإرسال لتصبح أقل من `400KB`، ورفع حد الـ Server Actions إلى 6MB في `next.config.ts`. |
| **استعلامات الدليل غير المحدودة وتسمم/تضخم الكاش:** جلب كامل الجدول أو تخزين أخطاء DB المؤقتة أو نصوص `?q=` العشوائية في `unstable_cache` يضغط الذاكرة ويُسمم الصفحات لـ 24 ساعة. | عالي | تقييد الاستعلامات بأسقف (`limit = 6` للرئيسية، `limit = 100` للقوائم، `50` للتقييمات)، وترقيم `PAGE_SIZE={12}`؛ ورمي الأخطاء داخل `cachedQuery` مع `app/error.tsx`؛ وعزل `?q=` خارج `unstable_cache` (بحد 100 حرف مع تعقيم `LIKE`/PostgREST و `isValidUuid`)، وحساب العدادات والتقييمات بدوال SQL (`get_public_category_counts`, `get_category_available_areas`, `get_technician_rating_breakdown`). |
| **تصادم الكوكيز على `localhost` و `signOut` الشامل:** تسجيل خروج غير الأدمن في `admin-app` يبطل جلسة العميل/الصنايعي. | عالي | تخصيص اسم كوكي مستقل لكل تطبيق (`sb-client-auth`, `sb-admin-auth`, `sb-tech-auth`) وتمرير `{ scope: 'local' }` لـ `signOut()`. |
| **التقييم الذاتي وتجاوز الحظر وسبام نموذج التواصل:** قيام صنايعي بتقييم نفسه أو محظور بفك حظره بـ `PATCH`، أو إغراق `contact_messages` عبر REST. | عالي | قيد RLS يمنع `t.user_id = auth.uid()` على `technician_reviews`، و `BEFORE UPDATE` Triggers تمنع غير الأدمن من تغيير `is_banned`/`is_deleted`/`status`، مع حظر `DELETE` للتقييم المخفي في RLS، و Trigger `enforce_contact_message_rate_limit` (3 رسائل / 10 دقائق لكل هاتف) + Honeypot + فحص `ALLOWED_SUBJECTS` الصارم. |
| **تسميم `sw.js` لكاش Next.js App Router أو تعطيل `POST`:** تخزين صفحات فنيين منتهي اشتراكهم أو اعتراض Server Actions. | عالي | ترويسة `Cache-Control: no-cache` على `/sw.js`، وتمرير مباشر (Network-Only) لكل طلبات `POST`, `/api/*`, `/auth/*`, `*.supabase.co`, و RSC. |
| **تجاوز `sitemap.ts` حد `2MB` في `unstable_cache`:** فشل توليد خريطة الموقع عند توسع الدليل. | متوسط | استدعاء `createPublicClient()` مباشرة داخل `sitemap.ts` مع `export const revalidate = 86400` وحد `.limit(5000)` بدون `cachedQuery`. |
| **بقاء بيانات منتهيي الاشتراك بالكاش (24h Expiry Lag) وسقف الكاش 2MB:** انتهاء الاشتراك بالوقت (`subscription_ends_at > now()`) لا يطلق حدث كتابة لإبطال الكاش تلقائياً، كما أن مدخلات `unstable_cache` محدودة بـ 2MB. | متوسط | ضبط مهلة أمان `revalidate: 86400` مع إبطال فوري لأي إجراء إداري عبر `/api/revalidate`، وتقييد الأعمدة المختارة في `getSearchModalData` (إسقاط مصغر) لضمان بقاء الحمولة دون حد 2MB. |
| **تراكم الملفات المعلقة (Storage Orphans):** نجاح رفع الصورة إلى التخزين وفشل إضافة السجل في قاعدة البيانات لسبب طارئ. | متوسط | معالجة العمليات داخل try/catch في Server Actions لحذف الملف في حال فشل إدراج السجل في قاعدة البيانات، مع دعم التدقيق الدوري. |
| **التمديد المزدوج للاشتراك (Double Extension Concurrency):** قيام الأدمن بتمديد يدوي لصنايعي بينما يوجد له طلب إيصال معلق. | متوسط | فحص برمجي صارم داخل Server Action في `admin-app` قبل تشغيل RPC يرفض التمديد اليدوي مع إظهار شارة تحذيرية في الواجهة لتوجيه الأدمن لاعتماد الإيصال المعلق مباشرة. |

--------------------------------------------------------------------------------

## Critical User Journeys (CUJs)

### CUJ 1: تصفح العميل للدليل والاتصال المباشر (Guest Directory Journey)
*   **Given**: عميل يفتح المنصة عبر هاتفه المحمول دون تسجيل دخول.
*   **When**: يختار مهنة معينة أو منطقة (أو كلاهما معاً) من شريط الفلاتر.
*   **Then**:
    1. يستعلم النظام من الـ View `public_technicians` عبر `cachedQuery` وبحد أقصى مقيد (`limit = 100` للتصنيفات والبحث) مرتباً ترتيباً حتمياً (`ORDER BY created_at DESC, id DESC`).
    2. في حال وجود نتائج: تُعرض كروت الصنايعية المؤهلين فقط متضمنة الصورة، الاسم، المهنة، المنطقة، ونبذة مختصرة، مع زر "اتصال" (`tel:01xxxxxxxxx`) وزر "واتساب" برابط دولي مطهر (`https://wa.me/201xxxxxxxxx`).
    3. في حال تجاوز النتائج 12 سجلاً: يظهر مكون الترقيم الرقمي `<Pagination PAGE_SIZE={12}>` للتنقل السلس عبر معامل الرابط (`?page=...`).
    4. في حال عدم وجود نتائج: يُعرض كارت الفراغ (Empty State) في المنتصف بأيقونة بحث ورسالة توضيحية وزر ثانوي "عرض كل المناطق".
    5. النقر على كارت الصنايعي يفتح صفحة البروفايل الكاملة `/technicians/[id]` مع شريط تواصل ثابت أسفل الشاشة على الموبايل.

### CUJ 2: تسجيل الصنايعي الجديد وإكمال التوثيق (Technician Onboarding)
*   **Given**: حرفي يزور صفحة الدخول `/login` (مع حماية اختيارية عبر `TurnstileWidget` وفحص `1 Account = 1 Role` عبر `get_my_account_role()`).
*   **When**: يسجل دخوله بحساب جوجل أو البريد الإلكتروني (مع تأكيد البريد)، ويملأ نموذج صفحة `/onboarding` (الاسم، المهنة، المنطقة، الهاتف، الواتساب، النبذة، وصورة شخصية اختيارية عبر `AvatarPicker`) ويلتقط صورة وجه البطاقة عبر `IdCardUploader`.
*   **Then**:
    1. يطهر النظام رقم الموبايل بصيغة `01[0125]xxxxxxxx` (`sanitizeEgyptianPhone`) ورقم الواتساب بصيغة `201[0125]xxxxxxxx` (`sanitizeEgyptianWhatsapp`).
    2. يتحقق المتصفح من رفض صيغ `HEIC/HEIF` بالهيدر الثنائي ويضغط الصورة عبر `compressImageForUpload` (`browser-image-compression`) لتصبح أقل من `400KB`.
    3. تُرفع صورة البطاقة عبر `submitOnboardingAction` إلى المخزن الخاص `id-cards` (حد أقصى `500KB`) بمسار `{user_id}/id-card-{uuid}.{ext}`، والصورة الشخصية الاختيارية إلى `avatars` (حد أقصى `500KB`) بمسار `{user_id}/avatar-{uuid}.{ext}` مع حذف الملفات المعلقة إذا فشل الإدراج.
    4. يُدرج سجل جديد في جدول `technicians` بحالة `verification_status = 'pending'` و `subscription_ends_at = NULL` و `is_verified = false` و `avg_rating = 0` و `reviews_count = 0`.
    5. يُعاد توجيه الصنايعي فوراً إلى لوحة التحكم `/dashboard` حيث تظهر له بطاقة الحالة (`VisibilityStatusCard`) بحالة "طلبك قيد المراجعة".

### CUJ 3: اعتماد البطاقة وتفعيل الشهر التجريبي الأول (Admin ID Approval & Trial Activation)
*   **Given**: أدمن يسجل دخوله إلى `admin-app` عبر البريد وكلمة المرور ويجتاز التحقق بجدول `admin_users`.
*   **When**: يفتح قسم "الصنايعية والتوثيق"، ويختار تبويب "قيد المراجعة"، وينقر على زر "معاينة البطاقة" (Lightbox Modal بـ Signed URL)، ثم ينقر على زر "قبول".
*   **Then**:
    1. يُنفّذ الـ Server Action في `admin-app` دالة الـ RPC الذرية `approve_technician(id, 30)` التي تمنح الصنايعي **فترة تجريبية مجانية أولى لمدة 30 يوماً** ذرياً وتحدّث حالته إلى `approved` مع قفل الصف بـ `FOR UPDATE` وتصفير `rejection_reason`.
    2. يُقفل حقل البطاقة نهائياً عبر الـ Trigger `trg_protect_technician_fields` لمنع التعديل اليدوي اللاحق.
    3. يظهر الصنايعي فوراً في الدليل العام للعملاء (`public_technicians`).

### CUJ 3b: رفض البطاقة وإعادة تقديمها من الصنايعي (ID Rejection & Resubmission Flow)
*   **Given**: أدمن يراجع بطاقة غير واضحة أو غير مطابقة، فينقر على "رفض" ويكتب سبب الرفض في حقل `rejection_reason`.
*   **When**: يسجل الصنايعي دخوله إلى لوحة التحكم `/dashboard`.
*   **Then**:
    1. تظهر بطاقة الحالة (`VisibilityStatusCard`) موضحة رفض طلب التوثيق مع عرض نص سبب الرفض بوضوح.
    2. يظهر نموذج إعادة رفع البطاقة (`RejectedIdReuploadForm`) ليتمكن الصنايعي من تصوير بطاقته مجدداً.
    3. عند رفع صورة جديدة عبر `reuploadRejectedIdCardAction` بمسار `{user_id}/id-card-{uuid}.{ext}`، يتحقق شرط `NEW.id_card_path IS DISTINCT FROM OLD.id_card_path`، فيقوم الـ Trigger `trg_protect_technician_fields` تلقائياً بإعادة الحالة إلى `pending` ومسح `rejection_reason` مع حذف الملف المرفوض السابق.

### CUJ 4: تجديد الاشتراك برفع الإيصال واعتماده (Receipt Renewal & Admin Approval)
*   **Given**: صنايعي موثق تنتهي فترة اشتراكه قريباً أو انتهت بالفعل، وتظهر له في `/dashboard?tab=subscription` الباقات الأربع المعتمدة من `subscription_plans` (`1m/3m/6m/1y` — `SubscriptionPlansSection`) وأرقام التحويل المعتمدة (`SubscriptionTransferCard` لفودافون كاش وإنستاباي).
*   **When**: يختار الباقة ويقوم بالتحويل ويرفع صورة إشعار الدفع مع ملاحظة اختيارية عبر `ReceiptUploadForm`.
*   **Then**:
    1. تُضغط الصورة لأقل من `400KB` وتُرفع عبر `submitRenewalRequestAction` بمسار `{user_id}/receipt-{uuid}.{ext}` إلى المخزن الخاص `receipts` (حد أقصى `750KB`)، ويُضاف سجل إلى جدول `subscription_requests` متضمناً `plan_code` بحالة `pending`.
    2. يُخفى نموذج الرفع ويظهر تنبيه `ReceiptUploadLockNotice` ("يوجد طلب تجديد قيد المراجعة") تماشياً مع الـ Index `idx_one_pending_per_technician`.
    3. يظهر الطلب في تبويب "طلبات الإيصالات المعلقة" في `admin-app`.
    4. عند ضغط الأدمن على "قبول وتمديد"، يُستدعى RPC `approve_subscription_request` ذرياً ليحدّث حالة الطلب إلى `approved` ويمد تاريخ انتهاء الاشتراك وفق مدة الباقة المختارة.

### CUJ 4b: رفض إيصال التحويل وإعادة الرفع (Receipt Rejection & Resubmission)
*   **Given**: أدمن يرفض إيصالاً غير صالح عبر دالة `reject_subscription_request` مع كتابة ملاحظة توضيحية (`admin_note`).
*   **When**: يفتح الصنايعي لوحة التحكم `/dashboard`.
*   **Then**:
    1. يظهر الطلب في سجل الطلبات (`SubscriptionHistoryCard`) بحالة "مرفوض" مع عرض ملاحظة الأدمن التوضيحية.
    2. يُعاد فك قفل نموذج رفع الإيصال تلقائياً (`ReceiptUploadForm`) لزوال حالة `pending`.
    3. يستطيع الصنايعي رفع إشعار تحويل صحيح ومتابعة حالته.

### CUJ 4c: تجديد الاشتراك عبر واتساب الإدارة (WhatsApp Renewal & Safeguard)
*   **Given**: صنايعي يفضل التجديد بالتواصل المباشر مع الإدارة.
*   **When**: ينقر على زر "تجديد عبر واتساب" في لوحة التحكم، فيفتح محادثة واتساب موجهة للرقم `NEXT_PUBLIC_ADMIN_WHATSAPP` برسالة جاهزة تتضمن اسمه ومعرف حسابه.
*   **Then**:
    1. بعد تأكيد التحويل في المحادثة، يفتح الأدمن صفحة الصنايعي في `admin-app`.
    2. يتحقق الـ Server Action برمجياً في قاعدة البيانات: إذا كان لدى الصنايعي طلب إيصال معلق (`pending`)، يرفض العملية ويظهر تحذيراً للأدمن يمنع التمديد المزدوج ويوجّهه لاعتماد الإيصال.
    3. إذا لم يكن هناك طلب معلق، ينقر الأدمن على "تمديد 30 يوم" لتشغيل RPC `extend_technician_subscription`.

### CUJ 5: إدارة تصنيفات المهن والمناطق (Admin Taxonomy Management)
*   **Given**: أدمن يفتح صفحة "المهن والمناطق" في `admin-app`.
*   **When**: يقوم بإضافة مهنة جديدة (الاسم والـ slug والأيقونة وترتيب العرض) أو منطقة جديدة، أو تعديل مهنة قائمة، أو تعطيل تفعيلها (`is_active = false`).
*   **Then**:
    1. تُنفّذ العمليات عبر Server Actions في `features/taxonomy/actions.ts`.
    2. تنعكس التعديلات فوراً على قوائم الفلاتر في الدليل العام ونماذج التسجيل في `client-app`.
    3. المهن أو المناطق المعطلة (`is_active = false`) تُحجب تلقائياً من قوائم الاختيار، ويحجب الـ View `public_technicians` تلقائياً أي صنايعي ينتمي لمهنة أو منطقة معطلة.

### CUJ 6: اكتشاف الدليل وتثبيت التطبيق (v2 SEO & PWA)
*   **Given**: زائر يبحث في محركات البحث أو يتصفح `client-app` من متصفح الهاتف خارج وضع `standalone`.
*   **When**: يزحف محرك البحث إلى `/sitemap.xml` و `/robots.txt`، أو يتفاعل الزائر مع موجه تثبيت PWA في الهاتف.
*   **Then**:
    1. توفر صفحات `/`, `/categories/[slug]`, و `/technicians/[id]` روابط `canonical` و `OpenGraph` و `JSON-LD` صالحة للفهرسة.
    2. يعرض موجه التثبيت خيار التثبيت لـ Android (`beforeinstallprompt`) أو خطوات iOS Safari، ويعمل `sw.js` دون اعتراض طلبات `POST` أو تخزين صفحات الفنيين في كاش المتصفح.

### CUJ 7: تسجيل دخول العميل وإكمال بياناته وتقييم الصنايعي (v2 Client Auth, Profile & Reviews)
*   **Given**: عميل في `client-app` يريد تقييم صنايعي في `/technicians/[id]` أو إدارة حسابه.
*   **When**: يسجل الدخول عبر البريد الإلكتروني وكلمة المرور أو عبر Google، ثم يُعرض له نموذج إكمال البيانات لمراجعة/تعديل اسمه وإدخال رقم هاتفه اختيارياً، وبعد الحفظ يختار التقييم (`1–5` نجوم) والتعليق.
*   **Then**:
    1. تُحفظ بيانات العميل في `client_profiles` مع الاحتفاظ بحالة إكمال الملف حتى لا يتكرر الإزعاج لاحقاً، مع إتاحة تعديل الاسم والهاتف من صفحة ملفه الشخصي.
    2. إذا لم يكن الحساب محظوراً، يُحفظ التقييم في `technician_reviews` (سجل واحد لكل عميل لكل صنايعي مع إمكانية التعديل)، ويُحدث عرض البروفايل ووسم `technician:<id>`.

### CUJ 8: إدارة المستخدمين والإشراف على التقييمات (v2 Admin Users & Reviews Control)
*   **Given**: أدمن مسجل الدخول في `admin-app`.
*   **When**: يفتح صفحة «المستخدمين» أو «التقييمات» في لوحة الإدارة.
*   **Then**:
    1. تعرض صفحة المستخدمين قائمة العملاء المسجلين (الاسم، البريد، رقم الهاتف اختياري، مزود الدخول، عدد التقييمات، الحالة)، مع إجراءات حظر/فك حظر المستخدم أو حذفه نهائياً.
    2. عند الحظر أو الحذف أو إخفاء تقييم مخالف، يُمنع المستخدم المحظور من إضافة/تعديل التقييمات وتنعكس التغييرات في `client-app` عبر إبطال وسوم الكاش المعنية.

--------------------------------------------------------------------------------


## Technical Plan (Architecture)

### 1. High-Level Architecture Overview
يتكون النظام من 3 تطبيقات Next.js منفصلة تحت مستودع Monorepo واحد، تشترك في نفس قاعدة بيانات Supabase ونفس مخازن الملفات وإعدادات الـ Tailwind CSS v4 ونظام التصميم:

```mermaid
graph TD
    subgraph Clients["المستخدمون"]
        Guest["العميل الزائر أو المسجل (موبايل / ديسكتوب)"]
        Tech["الصنايعي (موبايل)"]
        Admin["الأدمن (لوحة التحكم)"]
    end

    subgraph ClientApp["client-app (Next.js - Port 3000)"]
        PublicDir["الدليل العام و SEO/PWA:<br/>/, /categories, /technicians/[id], /search, /favorites<br/>sitemap.ts, robots.ts, manifest.ts, sw.js"]
        PublicCache["قراءة الدليل العام: Stateless Public Client + cachedQuery ISR<br/>(بدون cookies في صفحات التصفح)"]
        ClientAuthIsland["جزيرة دخول العملاء والملف والتقييمات:<br/>scoped proxy.ts + ClientSessionProvider<br/>/login, /auth/*, /complete-profile, /reset-password, /account<br/>(Google + Email, Cookie: sb-client-auth)"]
    end

    subgraph TechApp["technician-app (Next.js - Port 3002)"]
        TechAuth["المصادقة: /(auth)/login, forgot-password, reset-password, auth/*<br/>(Google + Email, Turnstile, RoleConflictCard, Cookie: sb-tech-auth)"]
        TechOnboard["التسجيل ورفع البطاقة: /onboarding<br/>(AvatarPicker اختياري + IdCardUploader, ضغط < 400KB ورفض HEIC)"]
        TechDash["لوحة التحكم: /dashboard<br/>(VisibilityStatusCard + EngagementStatsCard + ReviewsReadOnlyList + SubscriptionPlansSection + ProfileEditForm)"]
        TechProxy["src/proxy.ts & server-guard.ts<br/>(Session Refresh, is_email_verified & 1 Account = 1 Role)"]
    end

    subgraph AdminApp["admin-app (Next.js - Port 3001)"]
        AdminAuth["دخول الأدمن: /login (Cookie: sb-admin-auth)"]
        AdminPages["الإدارة: /, /technicians, /subscriptions,<br/>/taxonomy, /messages, /reviews, /users"]
        AdminProxy["src/proxy.ts<br/>(Session, scope:local SignOut & is_admin Check)"]
    end

    subgraph SupabasePlatform["Supabase Platform (DB & Storage)"]
        PublicView[("Views (SECURITY DEFINER):<br/>public_technicians (avg_rating, reviews_count)<br/>public_technician_reviews")]
        Tables[("PostgreSQL Tables:<br/>technicians, categories, areas,<br/>subscription_requests, admin_users,<br/>contact_messages, client_profiles, technician_reviews")]
        RPCs["RPC Functions & Triggers:<br/>approve_technician, extend_technician_subscription,<br/>approve_subscription_request, reject_subscription_request,<br/>admin_create_technician, sync_technician_rating_stats"]
        Buckets["Storage Buckets:<br/>avatars (Public)<br/>id-cards (Private)<br/>receipts (Private)"]
    end

    Guest -->|تصفح وبحث واتصال بدون حساب| PublicDir
    PublicDir -->|قراءة فقط بدون كوكيز| PublicCache
    PublicCache --> PublicView
    Guest -->|دخول اختياري بالبريد أو جوجل للتقييم| ClientAuthIsland
    ClientAuthIsland -->|إكمال الملف والتقييم وإبطال الكاش الحبيبي| Tables

    Tech -->|دخول بجوجل / بريد| TechAuth
    TechAuth -->|تسجيل ورفع البطاقة| TechOnboard
    TechOnboard -->|إكمال البيانات| TechDash
    TechDash -->|Server Actions| Tables
    TechDash -->|رفع صور مضغوطة| Buckets

    Admin -->|دخول بالبريد| AdminAuth
    AdminAuth -->|فحص جدول admin_users| Tables
    AdminPages -->|Server Actions & RPCs| RPCs
    AdminPages -->|إدارة الرسائل والمستخدمين والتقييمات| Tables
    AdminPages -->|معاينة بـ Signed URLs| Buckets
    RPCs -->|تعديل ذري وتحديث الإحصائيات| Tables
```

---

### 2. Feature-Based Architecture & Boundaries
تطبيقاً للقواعد الصارمة المعتمدة في [AGENTS.md](file:///e:/My-Projects-New/daleel-al-sanay3ya/AGENTS.md#L23-L69)، يُقسَّم الكود بالكامل داخل مجلدات ميزات (`src/features/<feature>/`) مع عزل مطلق لمنطق الاتصال بالبيانات عن واجهات المستخدم:

#### قواعد الفصل الإلزامية:
1. **ممنوع استيراد عميل Supabase داخل مكونات الواجهة (`components/`):** تستقبل المكونات بياناتها كـ `props` وتنفذ العمليات باستدعاء دوال خادمة (`Server Actions`) فقط.
2. **`queries.ts` (Server-side Reads Only):** يستورد `createServerClient` في `admin-app` و `technician-app` (وكذلك استعلامات الحساب الخاص للعميل في `/account` و `/complete-profile` فقط)، بينما يستورد حصراً `createPublicClient` مع تغليف `cachedQuery` في كافة قراءات الدليل العام في `client-app` بدون كوكيز أو هيدرز.
3. **`actions.ts` (Server Actions Writes):** يحتوي على `"use server"` لمعالجة إرسال النماذج، التحقق من المدخلات، استدعاء الـ RPCs، وتحديث مسارات الكاش عبر `revalidatePath` أو إبطال وسوم `client-app` عبر `revalidateTag` / `revalidateClientTags`. (في `client-app`: `home/actions.ts` لإرسال رسائل التواصل بالإدراج فقط دون `.select()`، و `client-auth/*-actions.ts` و `reviews/actions.ts` لجلسة العميل والتقييمات، بينما تعمل المفضلة عبر `GET /api/favorites`).
4. **`src/lib/storage.ts`:** المصدر الحصري لعمليات التخزين: بناء الروابط العامة للصور الشخصية (`buildAvatarUrl`)، وتوليد الروابط المؤقتة المشفرة (`getSignedUrl`) للبطاقات والإيصالات.
5. **صفحات التطبيق (`src/app/**/page.tsx`):** صفحات رقيقة جداً (Thin Pages) تجلب البيانات عبر استدعاء دوال `queries.ts` وتمررها للمكون الرئيسي للميزة مباشرة دون كتابة كود JSX ممتد.
6. **المكونات الصماء (`src/components/ui/`):** مكونات واجهة بحتة قابلة لإعادة الاستخدام (Button, Input, Badge, Modal, Toast) خالية تماماً من منطق الأعمال وقواعد البيانات.

#### مجلدات الميزات وهيكلية الملفات:
```text
admin-app/src/
├── proxy.ts                       # التحقق من الجلسة والصلاحية عبر is_admin() مع signOut({ scope: "local" }) وكوكي sb-admin-auth
├── app/
│   ├── layout.tsx                 # lang="ar" dir="rtl" + خط Cairo + globals.css
│   ├── login/page.tsx             # صفحة دخول الأدمن (Thin Page)
│   └── (admin)/                   # مسارات محمية بقائمة جانبية
│       ├── layout.tsx             # Sidebar + ThemeToggle
│       ├── page.tsx               # لوحة الإحصائيات العامة (Overview)
│       ├── technicians/page.tsx   # قائمة التوثيق وفحص البطاقات
│       ├── subscriptions/page.tsx # طلبات الإيصالات وتمديد الاشتراكات
│       ├── taxonomy/page.tsx      # تصنيفات المهن والمناطق
│       ├── messages/page.tsx      # صندوق رسائل التواصل الواردة من الزوار
│       ├── reviews/page.tsx       # [v2] مراجعة وإخفاء/حذف تقييمات الصنايعية
│       └── users/page.tsx         # [v2] إدارة حسابات العملاء (عرض، حظر/فك حظر، تطهير/حذف)
├── features/
│   ├── auth/                      # actions.ts, queries.ts, components/LoginForm.tsx
│   ├── overview/                  # queries.ts, types.ts, components/OverviewCards.tsx
│   ├── taxonomy/                  # queries.ts, actions.ts, components/
│   ├── technicians/               # queries.ts, actions.ts, components/
│   ├── subscriptions/             # queries.ts, actions.ts, components/
│   ├── messages/                  # queries.ts, actions.ts, types.ts, components/ (MessagesManager, MessagesTable, MessageDetailsModal)
│   ├── reviews/                   # [v2] queries.ts, actions.ts, types.ts, components/ (ReviewsManager, ReviewsTable, ReviewModerationModal)
│   └── users/                     # [v2] queries.ts, actions.ts, types.ts, components/ (UsersManager, UsersTable, UserDetailsModal)
├── components/
│   ├── ui/                        # Button, Input, Textarea, Badge, Modal, Dialog, Select, Tabs, Pagination, Skeleton
│   └── layout/                    # Sidebar.tsx, ThemeToggle.tsx
└── lib/
    ├── supabase/                  # client.ts, server.ts (كوكي معزول sb-admin-auth؛ بدون SERVICE_ROLE_KEY)
    ├── revalidate-client.ts       # revalidateClientTags (Non-blocking 3s timeout)
    ├── storage.ts                 # getSignedUrl()
    └── utils.ts                   # cn(), formatTelUrl(), formatEgyptianWhatsAppUrl()

client-app/
├── public/
│   ├── sw.js                      # [v2] Service Worker مقيد النطاق للأصول الثابتة وصفحة /offline فقط
│   └── web-app-manifest-512x512.png # صورة OpenGraph الافتراضية (DEFAULT_OG_IMAGE) وأيقونات PWA
└── src/
    ├── proxy.ts                   # [v2] Proxy محصور النطاق لمسارات /account, /complete-profile, /reset-password, /login, /forgot-password فقط (تحديث كوكي sb-client-auth وترويسات no-store دون استعلامات DB/RPC)
    ├── app/
    │   ├── layout.tsx             # lang="ar" dir="rtl" + Cairo + metadataBase + ClientSessionProvider (متصفح فقط) + Header + Footer + MobileBottomNav + InstallPromptBanner
    │   ├── error.tsx              # حد استرداد الأخطاء العربية عند فشل استعلامات ISR الحرجة
    │   ├── manifest.ts            # [v2] تعريف PWA Web App Manifest
    │   ├── sitemap.ts             # [v2] خريطة موقع XML ديناميكية (revalidate = 86400, createPublicClient)
    │   ├── robots.ts              # [v2] قواعد الزحف ومنع فهرسة /api, /search, /favorites, /offline, /login, /auth, /account, /complete-profile, /forgot-password, /reset-password
    │   ├── offline/page.tsx       # [v2] صفحة بديلة خفيفة عند انقطاع الإنترنت
    │   ├── page.tsx               # الصفحة الرئيسية (Stateless ISR عبر cachedQuery)
    │   ├── search/page.tsx        # صفحة البحث الشامل (force-dynamic + searchPublicTechnicians + Suspense)
    │   ├── categories/page.tsx    # شبكة المهن (canonical + JSON-LD)
    │   ├── categories/[slug]/page.tsx # صفحة مهنة (canonical + JSON-LD + searchParams + sort)
    │   ├── technicians/[id]/page.tsx  # بروفايل الصنايعي (canonical + JSON-LD + تقييمات منشورة + breakdown + جزيرة Client Reviews)
    │   ├── favorites/page.tsx     # المفضلة المحلية (robots: noindex)
    │   ├── (auth)/                # [v2] مجموعة مسارات المصادقة للعميل
    │   │   ├── login/page.tsx     # دخول/تسجيل العميل (البريد وكلمة المرور + Google Sign-In)
    │   │   ├── forgot-password/page.tsx # طلب استعادة كلمة المرور للعميل
    │   │   ├── reset-password/page.tsx  # تعيين كلمة المرور الجديدة
    │   │   ├── complete-profile/page.tsx # إكمال/تأكيد بيانات العميل بعد الدخول
    │   │   └── auth/
    │   │       ├── callback/route.ts # تبادل OAuth Code وفحص roleVerificationFailed/profileSyncError
    │   │       ├── confirm/route.ts  # تأكيد code أو token_hash (verifyOtp + recovery)
    │   │       └── signout/route.ts  # POST لإنهاء الجلسة محلياً (scope: local)
    │   ├── account/page.tsx       # [v2] إدارة ملف العميل وتقييماته (force-dynamic + error card)
    │   ├── (legal)/               # about, terms, privacy
    │   ├── api/                   # revalidate/route.ts, search-data/route.ts, favorites/route.ts
    │   ├── not-found.tsx
    │   └── loading.tsx
    ├── features/                  # home, categories, technicians, search, favorites, about, legal, client-auth, reviews
    │   ├── home/                  # queries.ts, actions.ts (submitContactMessageAction), validation.ts (ALLOWED_SUBJECTS الصارم), types.ts, components/
    │   ├── categories/            # queries.ts (SQL counts/areas/sort), types.ts, utils.ts, components/
    │   ├── technicians/           # queries.ts (PUBLIC_TECHNICIAN_FIELDS 17 عموداً مع category_slug), types.ts, components/
    │   ├── search/                # queries.ts (عزل ?q= عن unstable_cache), types.ts, utils.ts, lib/search-engine.ts, hooks/, components/
    │   ├── favorites/             # queries.ts (تجميع عبر getPublicTechnicianById), types.ts, hooks/ (useFavorites, useFavoriteTechnicians), lib/storage.ts, components/
    │   ├── about/ & legal/        # مكونات الصفحات التعريفية والقانونية
    │   ├── client-auth/           # [v2] types.ts, sync-profile.ts, server-guard.ts (requireVerifiedClient), queries.ts (getCurrentClientProfile, getMyClientReviews), auth-actions.ts, profile-actions.ts, recovery-actions.ts, email-validation.ts, action-helpers.ts (resolveSafeOrigin), hooks/ (useClientSession, useClientSignOut, useGoogleSignIn), components/ (ClientSessionProvider, ClientAuthForm, CompleteProfileForm, AccountProfileForm, HeaderAccountButton, ...)
    │   └── reviews/               # [v2] types.ts, queries.ts (fetchTechnicianReviews, fetchTechnicianRatingBreakdown), actions.ts (upsertReviewAction, deleteMyReviewAction بإبطال موثوق من DB), hooks/useMyTechnicianReview.ts, components/ (TechnicianReviewsSection, ReviewForm, ReviewCard, RatingSummary, ...)
    ├── components/
    │   ├── ui/                    # Button, Badge, Card, Skeleton, Input, Textarea, Select, Avatar, Separator, BottomSheet, Dialog, WhatsAppIcon, SiteLoading, Pagination
    │   └── layout/                # Header, Footer, MobileBottomNav, FloatingWhatsAppButton, ScrollToTopButton, ThemeToggle, InstallPromptBanner
    └── lib/
        ├── supabase/              # public.ts (Stateless الدليل العام), client.ts (Browser SSR cookie: sb-client-auth), server.ts (مقيد بـ /auth/* و /account و /complete-profile و actions المصادقة/التقييمات فقط)
        ├── cache/                 # tags.ts, cached-query.ts, index.ts
        ├── seo.ts                 # [v2] دوال بناء JSON-LD بأمان وإعدادات Canonical/OG
        ├── storage.ts             # buildAvatarUrl()
        ├── constants.ts           # APP_NAME, ITEMS_PER_PAGE = 12, DEFAULT_OG_IMAGE, ADMIN_PHONE_NUMBER, ADMIN_WHATSAPP_NUMBER, getSiteUrl(), getAdminContact(), getTechnicianPortalUrl()
        ├── utils.ts               # cn(), UUID_REGEX, isValidUuid(), escapePostgrestLike(), sanitizePostgrestOrToken(), normalizeArabicDigits(), formatTelUrl(), formatEgyptianWhatsAppUrl(), formatPhoneNumber(), sanitizeEgyptianPhone(), getCategoryColorVar(), formatArabicDate()
        └── hooks/                 # useBodyScrollLock, useCopyToClipboard, useFocusTrap, useLocalStorageStore, usePwaInstall

technician-app/src/
├── proxy.ts                       # تحديث الجلسات وحماية /onboarding و /dashboard بكوكي sb-tech-auth وترويسات no-store
├── app/
│   ├── layout.tsx                 # lang="ar" dir="rtl" + خط Cairo + Header + Footer + globals.css
│   ├── page.tsx                   # بوابة التوجيه الجذرية لبوابة الصنايعية
│   ├── loading.tsx / error.tsx / not-found.tsx
│   ├── (auth)/                    # مجموعة مسارات المصادقة والاستعادة
│   │   ├── login/page.tsx         # دخول وتسجيل الصنايعي (Google + Email + Turnstile)
│   │   ├── forgot-password/page.tsx
│   │   ├── reset-password/page.tsx
│   │   └── auth/
│   │       ├── callback/route.ts  # تبادل OAuth Code وفحص البريد والدور والتوجيه لـ /onboarding أو /dashboard
│   │       ├── confirm/route.ts   # تأكيد code أو token_hash (signup + recovery)
│   │       └── signout/route.ts   # POST لإنهاء الجلسة محلياً (scope: local)
│   ├── onboarding/page.tsx        # استكمال البيانات وتصوير البطاقة (requireUnboardedTechnician)
│   └── dashboard/page.tsx         # لوحة تحكم الصنايعي (requireOnboardedTechnician + تبويبات URL ?tab=...)
├── features/
│   ├── auth/                      # types.ts, queries.ts, server-guard.ts, auth-actions.ts, recovery-actions.ts, action-helpers.ts, email-validation.ts, hooks/ (useGoogleSignIn, useTechSession), components/ (TechAuthForm, TechAuthFeedbackBanners, ForgotPasswordForm, ResetPasswordForm, ResendConfirmationBox, RoleConflictCard, TurnstileWidget, AuthBenefitsPanel, HeaderSignOutButton)
│   ├── onboarding/                # types.ts, queries.ts (getOnboardingFormOptions), actions.ts (submitOnboardingAction), components/ (OnboardingForm, OnboardingContactFields, OnboardingGuideAside, IdCardUploader, IdCardPrivacyNotice)
│   └── dashboard/                 # types.ts, queries.ts (getDashboardData), profile-actions.ts (updateProfileAction), verification-actions.ts (reuploadRejectedIdCardAction), subscription-actions.ts (submitRenewalRequestAction), visibility.ts, analytics.ts, report-links.ts, components/ (DashboardView, DashboardNavRail, OverviewTab, VisibilityStatusCard, VisibilityConditionsList, OverviewQuickActionsCard, EngagementStatsCard, EngagementKpiStrip, EngagementDailyChart, EngagementRecentDaysList, ReviewsReadOnlyList, SubscriptionPlansSection, SubscriptionTransferCard, ReceiptUploadForm, ReceiptUploadLockNotice, SubscriptionHistoryCard, ProfileEditForm, ProfileAvatarPicker, ProfileIdentitySidebar, RejectedIdReuploadForm, ShareProfileButton)
├── components/
│   ├── ui/                        # Avatar, AvatarPicker, Badge, Button, Card, Input, Select, Skeleton, Textarea, WhatsAppIcon
│   └── layout/                    # Header.tsx, Footer.tsx, ThemeToggle.tsx
└── lib/
    ├── supabase/                  # client.ts, server.ts (كوكي معزول sb-tech-auth)
    ├── storage.ts                 # حدود 500KB/750KB، فحص Magic Bytes، uploadGeneratedImageWithPrefix، deleteUnreferencedStorageObject، buildAvatarUrl
    ├── image-compression.ts       # compressImageForUpload (< 400KB عبر browser-image-compression) ورفض HEIC/HEIF
    ├── utils.ts                   # cn, normalizeArabicDigits, sanitizeEgyptianPhone, sanitizeEgyptianWhatsapp, formatEgyptianWhatsAppUrl, formatPhoneNumber, isValidUuid, getCategoryColorVar, formatArabicFullDate
    ├── constants.ts               # getAdminContact, getClientAppUrl, getSiteUrl, getTurnstileSiteKey, VODAFONE_CASH_NUMBER, INSTAPAY_HANDLE
    ├── cache-tags.ts              # buildTechnicianCacheTags, extractRelationSlug
    └── revalidate-client.ts       # revalidateClientTags (Non-blocking 3s timeout)
```

---

### 3. Data Models & Database Contract
قاعدة البيانات تتبع مخطط [docs/SCHEMA.sql](file:///e:/My-Projects-New/daleel-al-sanay3ya/docs/SCHEMA.sql) مع الضوابط المعتمدة:

```mermaid
erDiagram
    admin_users {
        uuid user_id PK
        timestamptz created_at
    end

    categories {
        uuid id PK
        text name UK
        text slug UK
        text icon
        boolean is_active
        int sort_order
        timestamptz created_at
    end

    areas {
        uuid id PK
        text name UK
        text slug UK
        boolean is_active
        int sort_order
        timestamptz created_at
    end

    technicians {
        uuid id PK
        uuid user_id UK
        text full_name
        uuid category_id FK
        uuid area_id FK
        text phone
        text whatsapp
        text bio
        text avatar_url
        text id_card_path
        verification_status_enum verification_status
        text rejection_reason
        timestamptz subscription_ends_at
        boolean is_active
        numeric avg_rating
        int reviews_count
        timestamptz created_at
        timestamptz updated_at
    end

    subscription_requests {
        uuid id PK
        uuid technician_id FK
        uuid user_id FK
        text receipt_path
        text note
        request_status_enum status
        text admin_note
        uuid reviewed_by FK
        timestamptz reviewed_at
        timestamptz created_at
    end

    contact_messages {
        uuid id PK
        text sender_name
        text phone
        text subject
        text message
        text status
        text admin_note
        uuid reviewed_by FK
        timestamptz reviewed_at
        timestamptz created_at
    }

    client_profiles {
        uuid user_id PK
        text full_name
        text email
        text phone
        text auth_provider
        boolean profile_completed
        boolean is_banned
        text banned_reason
        timestamptz banned_at
        boolean is_deleted
        timestamptz deleted_at
        timestamptz created_at
        timestamptz updated_at
    }

    technician_reviews {
        uuid id PK
        uuid technician_id FK
        uuid user_id FK
        smallint rating
        text comment
        text status
        text hidden_reason
        text admin_note
        timestamptz created_at
        timestamptz updated_at
    }

    categories ||--o{ technicians : "belongs to"
    areas ||--o{ technicians : "serves in"
    technicians ||--o{ subscription_requests : "submits"
    technicians ||--o{ technician_reviews : "receives"
    client_profiles ||--o{ technician_reviews : "authors"
```

#### العقود والمعايير الإلزامية:
1. **الـ View العام (`public_technicians`):**
   - يعمل بسياق `SECURITY DEFINER` (صلاحيات المالك لتجاوز RLS بأمان).
   - لا يحتوي إطلاقاً على حقل `id_card_path` أو معرفات المستخدمين الخاصة `user_id`.
   - يدمج أسماء المهن والمناطق النشطة (`c.is_active = true AND a.is_active = true`).
   - يُطبّق فلترة صارمة: `verification_status = 'approved' AND is_active = true AND subscription_ends_at > now()`.
   - يضيف في نهاية قائمة الأعمدة (`avg_rating`, `reviews_count`, `c.slug AS category_slug`) لعرض النجوم وعدد المراجعات في جميع كروت الدليل وبروفايل الصنايعي والفرز حسب الأعلى تقييماً (`ORDER BY avg_rating DESC, reviews_count DESC, created_at DESC, id DESC`) وتوفير `category_slug` مباشرة دون استعلام إضافي على `categories`.
2. **الـ View العام للتقييمات (`public_technician_reviews` — `[v2]`):**
   - يعمل بسياق `SECURITY DEFINER` ويختار حصراً: `r.id, r.technician_id, r.rating, r.comment, r.created_at, r.updated_at, cp.full_name AS reviewer_name`.
   - يدمج مع `client_profiles` بشرط: `r.status = 'published' AND cp.is_banned = false AND cp.is_deleted = false`.
   - يمنع تسريب أي بريد إلكتروني (`email`) أو رقم هاتف (`phone`) أو `user_id` للعملاء في القراءة العامة.
3. **حماية التقييمات وملفات العملاء وفصل الأدوار (`[v2]`, Migrations `005–012`):**
   - **إنشاء كسول (Lazy Creation):** لا يُنشأ `client_profiles` عبر Trigger على `auth.users` لتفادي إدراج الصنايعية والأدمن كعملاء؛ يُنشأ الصف حصراً من داخل تدفق `client-app` مع ربط `INSERT` بالبريد المؤكد في JWT (`lower(trim(email)) = lower(trim(auth.jwt() ->> 'email'))`) وفحص `is_email_verified()` و `has_client_exclusive_role()`.
   - **عزل الأدوار الثلاثي الذري (`1 Account = 1 Role`):** دوال `get_my_account_role()`, `has_client_exclusive_role()`, `has_technician_exclusive_role()`, `is_own_technician(uuid)`، وتريجر `enforce_single_account_role()` على `admin_users` و `technicians` و `client_profiles` باستخدام `pg_advisory_xact_lock`.
   - **منع التلاعب عبر REST API:** تريجر `BEFORE UPDATE` على `client_profiles` يمنع غير الأدمن من تغيير `user_id`, `email`, `auth_provider`, `is_banned`, `banned_reason`, `banned_at`, `is_deleted`, `deleted_at`. وتريجر `BEFORE UPDATE` على `technician_reviews` يمنع غير الأدمن من تغيير `status`, `hidden_reason`, `admin_note`, `technician_id`, `user_id` أو تعديل تقييم مخفي (`status = 'hidden'`)، وتقيد سياسة `DELETE` العميل بحذف تقييمه المنشور (`status = 'published' AND has_client_exclusive_role()`) فقط.
   - **منع التقييم الذاتي والتكرار:** قيد `UNIQUE (technician_id, user_id)` مع شرط RLS في `INSERT`: التحقق من `cp.is_banned = false AND cp.is_deleted = false AND cp.profile_completed = true` ومنع تقييم الصنايعي لنفسه (`NOT EXISTS (SELECT 1 FROM public.technicians t WHERE t.id = technician_id AND t.user_id = auth.uid())`).
   - **مزامنة المتوسطات بأمان (`recalculate_technician_rating`):** Trigger `AFTER INSERT OR UPDATE OR DELETE` على `technician_reviews` و `AFTER UPDATE OF is_banned, is_deleted` على `client_profiles` يضبط `app.allow_rating_sync = 'on'`، ويحدث `avg_rating` و `reviews_count` في `technicians` داخل كتلة `BEGIN ... EXCEPTION` تضمن إعادة ضبط `app.allow_rating_sync` إلى `'off'` دائماً.
   - **دوال القراءة التجميعية وحماية `contact_messages` (Migration `012`):** دوال SQL (`get_public_category_counts()`, `get_category_available_areas(uuid)`, `get_technician_rating_breakdown(uuid)`) لإلغاء مسح 1000 صف في JS؛ وتريجر `enforce_contact_message_rate_limit()` على `contact_messages` (بحد 3 رسائل كل 10 دقائق لكل هاتف عبر `pg_advisory_xact_lock`).
4. **فهارس الأداء ومنع التضارب:**
   - `idx_technicians_directory`، `idx_technicians_category_rating_sort` (الجزئي لفرز التقييم)، وفهارس `pg_trgm` GIN على `full_name` و `bio`؛ و `idx_one_pending_per_technician`؛ و `idx_technician_reviews_tech_status`، `idx_client_profiles_status`، `idx_contact_messages_phone_created`.
5. **التريجر الحامي (`trg_protect_technician_fields`):**
   - يقفل تعديل `id_card_path` نهائياً بعد اعتماد الحساب (`approved`).
   - يمنع الصنايعي من تعديل `is_active` أو `subscription_ends_at` أو `user_id` أو `avg_rating` أو `reviews_count`.
   - عند إعادة رفع بطاقة جديدة بحساب مرفوض (`rejected`)، إذا كان `NEW.id_card_path IS DISTINCT FROM OLD.id_card_path`، يُعيد الحالة تلقائياً إلى `pending` ويصفر `rejection_reason`.

---

### 4. Storage Architecture & Image Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Tech as الصنايعي (الموبايل)
    participant UI as IdCardUploader / ReceiptUploadForm
    participant Action as Server Action (actions.ts)
    participant Storage as Supabase Storage (Private)
    participant DB as PostgreSQL (technicians)

    Tech->>UI: اختيار/التقاط الصورة بكاميرا الموبايل
    UI->>UI: رفض HEIC + ضغط الصورة (< 400KB)
    UI->>Action: إرسال FormData بالملف المضغوط
    Action->>Action: فحص Magic Bytes وتوليد مسار: {user_id}/id-card-{uuid}.{ext}
    Action->>Storage: رفع الملف إلى Private Bucket (id-cards)
    Storage-->>Action: تأكيد الرفع بنجاح
    Action->>DB: تحديث/إدراج id_card_path
    alt نجاح إدراج قاعدة البيانات
        DB-->>Action: تم الحفظ
        Action-->>UI: نجاح التوثيق والتحويل لـ /dashboard
    else فشل في قاعدة البيانات
        DB-->>Action: خطأ (Validation / Constraint)
        Action->>Storage: حذف الكائن المعلق (deleteUnreferencedStorageObject)
        Action-->>UI: إظهار رسالة خطأ واضحة
    end
```

#### مواصفات المخازن وسياسات الوصول:
*   **`avatars` (Public):** لصور البروفايل الشخصية (حد أقصى `500KB`، مسار `{user_id}/avatar-{uuid}.{ext}` عند التسجيل أو `{user_id}/{uuid}.{ext}` عند التعديل). متاح للقراءة العامة بدون تشفير. الرابط العام يُبنى برمجياً عبر `buildAvatarUrl()` (`${SUPABASE_URL}/storage/v1/object/public/avatars/${avatar_url}`).
*   **`id-cards` (Private):** لصور البطاقات الشخصية (حد أقصى `500KB`، مسار `{user_id}/id-card-{uuid}.{ext}`). يُقفل الوصول العام كلياً؛ ولا يُقرأ إلا عبر Signed URLs مؤقتة (صلاحية 5 دقائق) مقتصرة على الأدمن أو صاحب الحساب.
*   **`receipts` (Private):** لإيصالات التحويل (حد أقصى `750KB`، مسار `{user_id}/receipt-{uuid}.{ext}`). وصول مقيد حصرياً عبر Signed URLs للأدمن وصاحب الحساب، ومحمي من الحذف والتعديل بعد الرفع.

---

### 5. Routing, Auth & Session Matrix
الجدول التالي يحدد بدقة سلوك التوجيه والحماية عبر التطبيقات الثلاثة:

| التطبيق | المسار المطلوب | حالة الجلسة (Auth Session) | حالة الحساب في DB | السلوك والتوجيه (Routing Behavior) |
|---|---|---|---|---|
| **client-app (3000)** | `/`, `/categories/**`, `/technicians/[id]`, `/search`, `/favorites` | زائر أو مسجل | غير مؤثر | تصفح كامل وعرض التقييمات المنشورة بدون قراءة `cookies()` أو `proxy.ts` أو إجبار على تسجيل الدخول (ISR / Public Client + `ClientSessionProvider` في المتصفح). |
| **client-app (3000)** | `/login`, `/forgot-password`, `/reset-password` | غير مسجل | غير مؤثر | `proxy.ts` يحدّث الكوكي ويضبط `no-store` دون استعلامات DB/RPC؛ وتتحقق الصفحة عبر `getCurrentClientProfile()` من الجلسة وتعرض نموذج الدخول أو رسالة خطأ قابلة للاسترداد عند فشل التحقق. |
| **client-app (3000)** | `/auth/callback` & `/auth/confirm` (& `POST /auth/signout`) | تبادل OAuth / OTP | فحص `client_profiles` | مزامنة `client_profiles` عبر `syncClientProfile`؛ يرفض غير المؤكد أو المحظور/المحذوف أو الدور المتعارض (`blockedRole`) أو فشل التحقق (`roleVerificationFailed`/`profileSyncError` مع `signOut` محلي)، ويوجه إلى `/reset-password` أو `/complete-profile?next=...` أو `next` باستخدام `resolveSafeOrigin(request)`. |
| **client-app (3000)** | `/complete-profile` | غير مسجل | غير مؤثر | توجيه فوري عبر `proxy.ts` أو الصفحة إلى `/login?next=...`. |
| **client-app (3000)** | `/complete-profile` | مسجل دخول | `profile_completed = false` | عرض الاسم المُعبّأ مسبقاً (قابل للتعديل) + رقم هاتف مصري اختياري (أو بطاقة تقييد/خطأ استرداد عند الحظر/فشل المزامنة) ثم التحويل إلى `next`. |
| **client-app (3000)** | `/account` | غير مسجل | غير مؤثر | توجيه فوري عبر `proxy.ts` أو الصفحة إلى `/login?next=/account`. |
| **client-app (3000)** | `/account` (`force-dynamic`) | مسجل دخول | لديه `client_profiles` | تعديل الاسم أو رقم الهاتف الاختياري، عرض التقييمات الشخصية (`getMyClientReviews`) أو حالة الحظر/الحذف/خطأ المزامنة، وتسجيل الخروج المحلي (`POST /auth/signout`). |
| **technician-app (3002)** | `/login`, `/forgot-password`, `/reset-password` | غير مسجل (أو recovery) | غير مؤثر | يُعرض نموذج دخول/استعادة الصنايعي (`TechAuthForm` / `ForgotPasswordForm` / `ResetPasswordForm`) مع `TurnstileWidget` الاختياري ورسائل التحقق (`TechAuthFeedbackBanners`). |
| **technician-app (3002)** | `/login` | مسجل دخول ومؤكد البريد | دور متعارض (`admin`/`client`) | عرض `RoleConflictCard` مع زر تسجيل الخروج المحلي (`POST /auth/signout`). |
| **technician-app (3002)** | `/login` | مسجل دخول ومؤكد البريد | لديه سجل في `technicians` | توجيه تلقائي فوري إلى `/dashboard` (أو `next` الآمن). |
| **technician-app (3002)** | `/login` | مسجل دخول ومؤكد البريد | لا يوجد سجل في `technicians` | توجيه تلقائي فوري إلى `/onboarding`. |
| **technician-app (3002)** | `/onboarding` | غير مسجل | غير مؤثر | حماية الـ Proxy (`sb-tech-auth`): توجيه فوري إلى `/login?next=/onboarding`. |
| **technician-app (3002)** | `/onboarding` | مسجل دخول | فحص `requireUnboardedTechnician` | يوجه غير المؤكد لـ `/login?error=unconfirmed`، والدور المتعارض لـ `RoleConflictCard`، ومن لديه سجل لـ `/dashboard`، ويُسمح لغير المكتمل بإكمال البيانات وتصوير البطاقة. |
| **technician-app (3002)** | `/dashboard` | غير مسجل | غير مؤثر | حماية الـ Proxy (`sb-tech-auth`): توجيه فوري إلى `/login?next=/dashboard`. |
| **technician-app (3002)** | `/dashboard` (`force-dynamic`) | مسجل دخول | فحص `requireOnboardedTechnician` | يوجه غير المؤكد لـ `/login?error=unconfirmed`، والدور المتعارض لـ `RoleConflictCard`، ومن لا يملك سجلاً لـ `/onboarding`، ويسمح لصاحب الحساب بالوصول للوحة التحكم (`DashboardView`). |
| **technician-app (3002)** | `/auth/callback`, `/auth/confirm`, `POST /auth/signout` | تبادل OAuth / OTP | فحص البريد والدور و `technicians` | فحص `isTechnicianEmailVerified` و `verifyTechnicianExclusiveRole` (`1 Account = 1 Role` عبر `get_my_account_role()`)، والتوجيه إلى `/reset-password` أو `/onboarding` أو `/dashboard` عبر `resolveSafeOrigin`. |
| **admin-app (3001)** | `/login` | غير مسجل | غير مؤثر | يُعرض نموذج دخول الأدمن بالبريد وكلمة المرور. |
| **admin-app (3001)** | `/(admin)/*` (شاملاً `/messages`, `/reviews`, `/users`) | غير مسجل | غير مؤثر | حماية الـ Proxy (`src/proxy.ts`): توجيه فوري إلى `/login`. |
| **admin-app (3001)** | `/(admin)/*` | مسجل دخول | معرفه غير مسجل في `admin_users` | إنهاء الجلسة محلياً (`signOut({ scope: 'local' })`) وتوجيهه إلى `/login` مع رسالة "غير مصرح". |
| **admin-app (3001)** | `/(admin)/*` | مسجل دخول | معرفه مسجل في `admin_users` | يُسمح بالدخول للوحة التحكم وإدارة التوثيق والاشتراكات والرسائل والتقييمات والمستخدمين. |

---

### 6. Security Invariants, Surgical Cache Engineering & SEO/PWA Rules
1. **عزل الجلسات والكوكيز بين التطبيقات الثلاثة (`[v2]`):**
   - يُضبط اسم الكوكي الخاص بكل تطبيق في `createBrowserClient` / `createServerClient` عبر `cookieOptions: { name: "sb-client-auth" }` في `client-app`، و `"sb-admin-auth"` في `admin-app`، و `"sb-tech-auth"` في `technician-app` لمنع تصادم الكوكيز عبر منافذ `localhost` (`3000/3001/3002`).
   - يستخدم `admin-app/src/proxy.ts` استدعاء `await supabase.auth.signOut({ scope: "local" })` لمنع إبطال جلسات العملاء أو الصنايعية على خادم Supabase.
2. **هندسة الكاش الجراحي مع التقييمات المجمعة في `public_technicians` (`[v2]`):**
   - فصل وسوم الإحصائيات عن وسوم الكروت: استعلاما `fetchCategoriesWithCounts` و `fetchSearchModalData` يعتمدان حصراً على وسوم `taxonomy:categories` و `taxonomy:areas` (لأنهما لا يعرضان نجوماً ولا أرقام تقييمات)، بينما تعتمد قوائم الكروت (`fetchHomeFeaturedTechnicians`, `fetchSearchTechnicians`, `getCategoryTechnicians`) على `home:featured` و `category:<slug>`.
   - **عند إضافة/تعديل/حذف تقييم في `client-app/src/features/reviews/actions.ts`:**
     1. إبطال فوري لبروفايل الصنايعي والمفضلة: `revalidateTag(CACHE_TAGS.technician(technicianId), { expire: 0 })` لضمان رؤية العميل لتقييمه وتحديث `avg_rating` فوراً في البروفايل دون تأخير.
     2. تحديث خلفي (Stale-While-Revalidate) لصفحة مهنة الصنايعي فقط: `revalidateTag(CACHE_TAGS.category(categorySlug), "max")` (دون مساس بـ `taxonomy:categories` أو المهن الـ 21 الأخرى).
     3. تحديث خلفي لقائمة الرئيسية والبحث: `revalidateTag(CACHE_TAGS.homeFeatured, "max")`.
   - **عند تدخل الإدارة في `admin-app` (إخفاء/حذف تقييم أو حظر/تطهير مستخدم):** تستدعي `revalidateClientTags` وسوم `technician:<id>` و `category:<slug>` و `home:featured`، ويطبق `/api/revalidate/route.ts` في `client-app` صلاحية `{ expire: 0 }` لوسوم `technician:*` لإزالة المحتوى المخالف فوراً و `"max"` لوسوم القوائم.
3. **قواعد SEO و PWA الصارمة في `client-app` (`[v2]`):**
   - **`sitemap.ts`:** يقرأ مباشرة عبر `createPublicClient()` بأعمدة صريحة (`slug, created_at` و `id, created_at`) وحد `.limit(5000)` وتشفير `encodeURIComponent(slug)` مع ضبط `export const revalidate = 86400` لتفادي حد `2MB` في `unstable_cache`.
   - **`JSON-LD` و `canonical`:** تعقيم كافة مخرجات `JSON.stringify` عبر `.replace(/</g, "\\u003c")`، وحجب `aggregateRating` في بروفايل الصنايعي عندما `reviews_count === 0`، وضبط `canonical` خالٍ من `searchParams` على `/categories/[slug]`، ومنع فهرسة `/favorites`, `/search`, `/login`, `/account`, `/complete-profile` في `robots.ts` و `metadata`.
   - **`sw.js` و `manifest.ts`:** ترويسة `Cache-Control: no-cache, no-store, must-revalidate` لـ `/sw.js` في `next.config.ts`؛ استثناء تام من كاش الـ Service Worker لطلبات `POST` و `/api/*` و `/auth/*` و `*.supabase.co` وطلبات `RSC` وصفحات الفنيين/المهن؛ كاش للأصول الثابتة فقط مع `/offline` عند تعطل التنقل؛ ووضع `InstallPromptBanner` أعلى `MobileBottomNav` وإخفاؤه في `/technicians/*` و `/login` و `/account` و `/complete-profile`.
4. **التحقق من صحة أرقام الهواتف:**
   - تطبيق دوال مركزية موحدة (`sanitizeEgyptianPhone` / `normalizeArabicDigits` في `client-app/src/lib/utils.ts` و `sanitizeEgyptianPhone` لصيغة الموبايل `01[0125]xxxxxxxx` + `sanitizeEgyptianWhatsapp` لصيغة الواتساب `201[0125]xxxxxxxx` في `technician-app/src/lib/utils.ts`) عند الإدخال: تحويل الأرقام المشرقية (`٠-٩`) للاتينية، وإزالة الفواصل والرموز، والتحقق بـ Regex للرقم المصري.
   - روابط واتساب تُبنى بصيغة موحدة دولياً: `https://wa.me/201xxxxxxxxx`.
5. **منع التمديد المزدوج للاشتراكات وحماية التخزين:**
   - فحص `pending` في `subscription_requests` قبل التمديد اليدوي + قفل `FOR UPDATE` في `approve_subscription_request`.
   - ضغط صور البطاقات والإيصالات بالمتصفح لأقل من `400KB`، مع ضبط `bodySizeLimit: '6mb'` في `next.config.ts`.


--------------------------------------------------------------------------------

## Non-Functional Requirements

### 1. Security & Privacy
*   **عزل بيانات التوثيق والهوية (ID Privacy):** صور البطاقات الشخصية (`id-cards`) وإيصالات التحويل (`receipts`) مخزنة في مخازن سحابية خاصة (Private Buckets) ومحمية بسياسات RLS مشددة، ولا تُعرض في المتصفح إلا عبر روابط مشفرة مؤقتة (Signed URLs) بصلاحية محددة بـ 5 دقائق للأدمن وصاحب الحساب فقط.
*   **حماية الدليل من تسريب البيانات الحساسة (Read Isolation):** الزوار والعملاء في `client-app` لا يمتلكون أي صلاحية قراءة مباشرة على جدول `technicians`. تتم القراءة حصرياً عبر الـ View `public_technicians` الذي يعمل بسياق المالك (`SECURITY DEFINER`) ومجرد تماماً من مسارات البطاقات ومعرفات الحسابات الخاصة.
*   **التحكم في الصلاحيات (RBAC & Route Protection):** لوحة الإدارة `admin-app` محمية عبر فحص جدول `admin_users` بدالة `is_admin()` على مستوى `src/proxy.ts` وخادم التطبيق، ويُطرد أي حساب لا يحمل صفة الأدمن فوراً عبر `signOut({ scope: 'local' })`.

### 2. Performance & Mobile Optimization
*   **ضغط الصور على العميل (Client Canvas Compression):** تُلتقط صور البطاقات والإيصالات عبر كاميرا الهاتف وتُضغط تلقائياً في المتصفح عبر HTML Canvas (أبعاد قصوى 1600px وجودة 75%) قبل الرفع، مما يقلص حجمها إلى أقل من `400KB` لتوفير استهلاك باقة الإنترنت ومنع تجاوز قيود الخادم.
*   **منع استنزاف ذاكرة الموبايل (Bounded Directory Queries):** استعلامات الدليل العام تعتمد حدوداً قصوى صارمة (`limit = 6` للرئيسية، `limit = 100` لقوائم التصنيفات والبحث والمفضلة) مع ترقيم `<Pagination PAGE_SIZE={12}>` وترتيب حتمي ثابت (`ORDER BY created_at DESC, id DESC`) لحماية متصفح الهاتف وتفادي وميض الواجهة.
*   **فهارس جزئية مخصصة (Partial Indexing):** فهرس `idx_technicians_directory` مفهرس جزئياً للصنايعية المعتمدين والنشطين فقط، وفهرس `idx_one_pending_per_technician` لمنع تكرار الطلبات المعلقة بأدنى استهلاك للموارد.

### 3. Reliability & Data Integrity
*   **الذرية وحماية العمليات التنافسية (Atomic Transitions & Concurrency):**
    - اعتماد وتفعيل الشهر التجريبي الأول للصنايعي يتم في استعلام تحديث ذري واحد في قاعدة البيانات.
    - استدعاء `approve_subscription_request` يطبق قفل الصفوف `FOR UPDATE` لمنع اعتماد الإيصال مرتين بالتزامن.
    - فحص برمجي صارم قبل التمديد اليدوي عبر واتساب يمنع التمديد المزدوج في حال وجود طلب إيصال معلق.
*   **استرجاع الملفات المعلقة (Storage Rollback):** عند رفع صورة بطاقة أو إيصال بنجاح وفشل إدراج السجل في قاعدة البيانات، يُنفذ كود Server Action استدعاء حذف فوري للكائن من التخزين لتفادي تراكم الملفات المعلقة.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

تطبيقاً للقرار المعماري المعتمد في `AGENTS.md` وخطة العمل، يتم بناء المشروع بنظام Monorepo مقسماً إلى 7 مراحل تنفيذية متسلسلة ومعزولة، تبدأ بـ `admin-app` أولاً لتأسيس البنية التحتية والمهن والمناطق، ثم الانتقال لـ `client-app`:

### Target Files to Create / Modify

#### المجموعة 0: التأسيس المشترك وقاعدة البيانات (Phase 0)
1. **`.gitignore`** (معدل ومحفوظ): استبعاد `node_modules/`، `.next/`، `.env*.local`، و `supabase/.temp/`.
2. **`AGENTS.md`** (معدل ومحفوظ): توثيق قواعد Git Monorepo، قواعد Feature-Based، وحظر استيراد Supabase في الواجهات.
3. **`docs/SCHEMA.sql`** (معدل ومحفوظ): المخطط المرجعي المحدث بالفهارس والتعليقات الأمنية.
4. **`supabase/migrations/001_initial_schema.sql`** (منشأ ومطبق): ملف الـ Migration الكامل المطبق على Supabase.

---

#### المجموعة 1: تأسيس لوحة الإدارة والمصادقة (admin-app: Phase 1)
5. **`admin-app/package.json`** (`Create`): إعداد حزم Next.js 15, React 19, TypeScript, Tailwind CSS v4, `@supabase/ssr`, `lucide-react`.
6. **`admin-app/next.config.ts`** (`Create`): إعداد `bodySizeLimit: '6mb'` للـ Server Actions وإعداد `remotePatterns` لدومين Supabase.
7. **`admin-app/src/app/globals.css`** (`Create`): تضمين متغيرات الألوان الدلالية الصارمة (`--background`, `--accent`, `--action`, إلخ) من `DESIGN.md`.
8. **`admin-app/src/app/layout.tsx`** (`Create`): إعداد `lang="ar" dir="rtl"`، خط Cairo، وسكريبت قراءة الثيم من `localStorage`.
9. **`admin-app/src/lib/supabase/client.ts`** (`Create`): تهيئة عميل المتصفح `createBrowserClient`.
10. **`admin-app/src/lib/supabase/server.ts`** (`Create`): تهيئة عميل الخادم `createServerClient` للتعامل مع الـ Cookies.
11. **`admin-app/src/lib/storage.ts`** (`Create`): دالة `getSignedUrl(bucket, path, expiresIn)` لمعاينة البطاقات والإيصالات بأمان.
12. **`admin-app/src/middleware.ts`** (`Create`): حماية مسارات `/(admin)/*` بالتحقق من الجلسة ومن صلاحية `is_admin()`.
13. **`admin-app/src/components/ui/Button.tsx`** (`Create`): زر قياسي يدعم الحالات الدلالية (`primary`, `action`, `secondary`, `danger`) مع مؤشر تحميل.
14. **`admin-app/src/components/ui/Input.tsx`** (`Create`): حقل إدخال قياسي مع التسمية ورسائل الخطأ وحواف `rounded-xl`.
15. **`admin-app/src/components/ui/Badge.tsx`** (`Create`): شارة الحالات (`approved`, `pending`, `rejected`, `expired`).
16. **`admin-app/src/components/ui/Modal.tsx`** (`Create`): نافذة منبثقة معتمة لمعاينة الصور (Lightbox) واتخاذ قرارات القبول والرفض.
17. **`admin-app/src/components/layout/Sidebar.tsx`** (`Create`): القائمة الجانبية للتنقل بين الأقسام، مع دعم Drawer على الموبايل.
18. **`admin-app/src/components/layout/ThemeToggle.tsx`** (`Create`): زر تبديل الوضع الفاتح والغامق.
19. **`admin-app/src/features/auth/actions.ts`** (`Create`): دوال `signIn(email, password)` و `signOut()`.
20. **`admin-app/src/features/auth/LoginForm.tsx`** (`Create`): نموذج دخول الأدمن مع التحقق وإظهار الأخطاء.
21. **`admin-app/src/app/login/page.tsx`** (`Create`): صفحة رقيقة (Thin Page) تستضيف `LoginForm`.
22. **`admin-app/src/app/(admin)/layout.tsx`** (`Create`): الهيكل العام المحمي بـ Sidebar وشريط علوي.

---

#### المجموعة 2: إدارة المهن والمناطق في الأدمن (admin-app: Phase 2)
23. **`admin-app/src/features/taxonomy/queries.ts`** (`Create`): دوال `fetchCategories()` و `fetchAreas()` لجلب المهن والمناطق بكافة حالاتها.
24. **`admin-app/src/features/taxonomy/actions.ts`** (`Create`): دوال إضافة وتعديل وتبديل تفعيل (`is_active`) وترتيب المهن والمناطق مع `revalidatePath`.
25. **`admin-app/src/features/taxonomy/TaxonomyManager.tsx`** (`Create`): واجهة تبويبات لإدارة المهن والمناطق ونماذج الإضافة والتعديل.
26. **`admin-app/src/app/(admin)/taxonomy/page.tsx`** (`Create`): صفحة رقيقة تجلب بيانات المهن والمناطق وتمررها لـ `TaxonomyManager`.

---

#### المجموعة 3: توثيق الصنايعية وفحص البطاقات (admin-app: Phase 3)
27. **`admin-app/src/features/technicians/queries.ts`** (`Create`): دوال جلب الصنايعية مفلترين بحسب التبويب (`pending`, `approved`, `rejected`, `all`).
28. **`admin-app/src/features/technicians/actions.ts`** (`Create`): 
    - `approveTechnician(id)`: استدعاء RPC `approve_technician(id, 30)` لتحديث ذري للحالة إلى `approved` وتفعيل الشهر التجريبي 30 يوماً مع قفل `FOR UPDATE`.
    - `rejectTechnician(id, reason)`: تسجيل سبب الرفض وتحديث الحالة لـ `rejected`.
    - `toggleTechnicianActive(id, currentStatus)`: إيقاف أو إعادة تفعيل الحساب فورياً.
    - `manualExtendSubscription(id, days)`: تمديد يدوي مع فحص مسبق لمنع التمديد المزدوج في حال وجود إيصال معلق.
29. **`admin-app/src/features/technicians/TechniciansList.tsx`** (`Create`): جدول عرض الصنايعية وتبويبات الفلترة وأزرار التحكم السريع.
30. **`admin-app/src/features/technicians/VerificationModal.tsx`** (`Create`): نافذة معاينة صورة البطاقة عبر Signed URL ونموذج إدخال سبب الرفض أو القبول.
31. **`admin-app/src/app/(admin)/technicians/page.tsx`** (`Create`): صفحة رقيقة تجلب قائمة الصنايعية وتمررها للمكون الرئيسي.

---

#### المجموعة 4: طلبات الإيصالات والاشتراكات واللوحة العامة (admin-app: Phase 4)
32. **`admin-app/src/features/subscriptions/queries.ts`** (`Create`): جلب طلبات الإيصالات مفلترة بتبويبات (`pending`, `approved`, `rejected`).
33. **`admin-app/src/features/subscriptions/actions.ts`** (`Create`): استدعاء RPC `approve_subscription_request` و `reject_subscription_request`.
34. **`admin-app/src/features/subscriptions/SubscriptionsList.tsx`** (`Create`): جدول متابعة الإيصالات وزر المعاينة.
35. **`admin-app/src/features/subscriptions/ReceiptModal.tsx`** (`Create`): نافذة فحص الإيصال بـ Signed URL وأزرار الاعتماد أو الرفض بملاحظة.
36. **`admin-app/src/app/(admin)/subscriptions/page.tsx`** (`Create`): صفحة رقيقة لطلبات الاشتراكات.
37. **`admin-app/src/features/overview/queries.ts`** (`Create`): حساب أرقام الإحصائيات الأربعة (طلبات توثيق معلقة، إيصالات معلقة، صنايعية نشطين، اشتراكات منتهية).
38. **`admin-app/src/features/overview/OverviewCards.tsx`** (`Create`): كروت الـ KPIs الأربعة بتنسيق شبكي جذاب.
39. **`admin-app/src/app/(admin)/page.tsx`** (`Create`): الصفحة الرئيسية للوحة تحكم الأدمن.

---

#### المجموعة 5: تطبيق الدليل العام للعملاء (client-app: Phase 5)
40. **`client-app/` الإعدادات والنمط الأساسي** (`Create/Verify`):
    - `package.json`: حزم Next.js 16.4.6, React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/turbopack`), `@supabase/supabase-js`, `@supabase/ssr`, `lucide-react`, وحزم `@radix-ui/*` (`react-avatar`, `react-dialog`, `react-select`, `react-separator`, `react-slot`, `react-tabs`) متوافقة تماماً مع `admin-app`.
    - `next.config.ts`: ضبط `images: { unoptimized: true, remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }] }` و `allowedDevOrigins: ["192.168.1.5"]` و `turbopack.rules` وترويسة `/sw.js` (بدون `bodySizeLimit`).
    - `src/app/globals.css`: متغيرات الألوان الدلالية من `DESIGN.md`، متغيرات ربط `shadcn/ui` (`--primary`, `--secondary`, `--destructive`, `--ring`, `--input`, `--radius-*`, `--font-sans`)، وتنسيقات `.custom-scrollbar` و `input[type="search"]`.
    - `src/app/error.tsx`: حد استرداد أخطاء عربي (`"use client"`) بمتغيرات الثيم الدلالية لاستعادة فشل استعلامات ISR الحرجة دون تخزين الخطأ في الكاش.
41. **`client-app/src/lib/` الأدوات المشتركة والخطافات** (`Create/Verify`):
    - `constants.ts`: ثوابت التطبيق المركزية (`APP_NAME`, `ITEMS_PER_PAGE = 12`, `DEFAULT_OG_IMAGE = "/web-app-manifest-512x512.png"`, `ADMIN_PHONE_NUMBER`, `ADMIN_WHATSAPP_NUMBER`, `getSiteUrl()`, `getAdminContact()`, `getTechnicianPortalUrl()`).
    - `utils.ts`: `cn()`, `UUID_REGEX`, `isValidUuid()`, `escapePostgrestLike()`, `sanitizePostgrestOrToken()`, `normalizeArabicDigits()`, `formatTelUrl()`, `formatEgyptianWhatsAppUrl()`, `formatPhoneNumber()`, `sanitizeEgyptianPhone()`, `getCategoryColorVar()`, `formatArabicDate()`.
    - `storage.ts`: دالة `buildAvatarUrl()` لبناء الروابط العامة لصور البروفايل من مخزن `avatars`.
    - `hooks/`: `useBodyScrollLock.ts`, `useCopyToClipboard.ts`, `useFocusTrap.ts`, `useLocalStorageStore.ts`, `usePwaInstall.ts`, `useHydrated.ts`, `useUrlState.ts`.
42. **`client-app/src/lib/supabase/public.ts`** (`Create/Verify`): عميل Supabase العام عديم الحالة `createPublicClient()` و `publicClient` باستخدام `NEXT_PUBLIC_SUPABASE_ANON_KEY` حصراً (حظر تام لـ `SUPABASE_SERVICE_ROLE_KEY` أو أي كوكيز/هيدرز) للقراءة الآمنة من View `public_technicians` و `public_technician_reviews`.
43. **`client-app/src/lib/cache/`** (`Create/Verify`):
    - `tags.ts`: سجل وسوم الكاش الحبيبي (`CACHE_TAGS`: `taxonomy:categories`, `taxonomy:areas`, `home:featured`, `category:<slug>`, `technician:<id>`).
    - `cached-query.ts`: مغلف `cachedQuery` المستند إلى `unstable_cache` بمهلة افتراضية 24 ساعة (`revalidate: 86400`) وسقف 2MB لكل مدخل، مع إلزام رمي أخطاء Supabase داخل الدالة المغلفة لمنع تسمم الكاش.
    - `index.ts`: تصدير موحد.
44. **`client-app/src/app/api/` نقاط الاستقبال العامة** (`Create/Verify`):
    - `revalidate/route.ts`: معالج `POST` بمبدأ Fail-Closed (`500` عند غياب `REVALIDATION_SECRET`، و `401` عند فشل التحقق من `x-revalidate-secret` عبر `Buffer.byteLength` + `crypto.timingSafeEqual`، و `400` عند فراغ `tags` أو تجاوز `30` وسماً)، مع `decodeURIComponent`، وفحص القائمة البيضاء (`/^[\p{L}\p{N}_-]+$/u` لـ `category:<slug>` و `/^[a-zA-Z0-9_\-]+$/` لـ `technician:<id>`)، واستدعاء `revalidateTag(validTag, { expire: 0 })` لـ `technician:*` و `"max"` لباقي الوسوم، وإرجاع `{ revalidated, tags, rejected?, timestamp }` (مع HTTP `200` وتجميع الوسوم المرفوضة في `rejected` عند وجود وسوم صالحة ضمن سقف الـ 30).
    - `search-data/route.ts`: مسار `GET` (`force-dynamic`) يستدعي `getSearchModalData()` المخبأ في `cachedQuery` ويرجع `503` مع `{ categories: [], areas: [], craftsmen: [] }` عند فشل الاتصال.
    - `favorites/route.ts`: مسار `GET` (`force-dynamic`) يقرأ `?ids=...` (حد 100 معرف صالح بـ `isValidUuid`) ويستدعي `getPublicTechniciansByIds()` ويرجع `200 { success: true, data }` أو `503 { success: false, data: [] }` عند الخطأ.
45. **`client-app/src/components/ui/`** (`Create/Verify`): مكونات واجهة صماء بنمط Radix و Semantic Tokens مع `index.ts`: `Button`, `Badge`, `Card`, `Skeleton`, `Input`, `Textarea`, `Select`, `Avatar`, `Separator`, `BottomSheet`, `WhatsAppIcon`, `SiteLoading`, `Pagination`.
46. **`client-app/src/components/layout/`** (`Create/Verify`):
    - `Header.tsx` (شعار المنصة، `NavLinks` متضمنة `/favorites` على الديسكتوب، `HeaderSearchButton` لاختصار `Ctrl+K`، `ThemeToggle`، `HeaderAccountButton`، وزر «انضم كصنايعي» لبورت `3002`), `Footer.tsx`, `FooterInstallButton.tsx`, `InstallPromptBanner.tsx`, `MobileBottomNav.tsx` (الرئيسية، التصنيفات، البحث، المفضلة مع عداد), `FloatingWhatsAppButton.tsx`, `ScrollToTopButton.tsx` (`bottom-20 md:bottom-6 start-4`), `ThemeToggle.tsx`, و `index.ts`.
    - قواعد واجهة الموبايل: في `/technicians/[id]` يتم إخفاء `MobileBottomNav` و `FloatingWhatsAppButton` لمنع التداخل مع `StickyProfileBar`.
47. **`client-app/src/features/home/`** (`Create/Verify`):
    - `types.ts`, `index.ts`, `validation.ts` (`validateContactInput`: تطبيع الهاتف عبر `normalizeArabicDigits`، تقييد صارم لـ `ALLOWED_SUBJECTS.has(subject)`، حدود `senderName` 2..100 و `phone` 8..20 و `message` 10..2000), `actions.ts` (`submitContactMessageAction`: فحص Honeypot `website` بصمت، ثم `createPublicClient().from("contact_messages").insert(...)` بدون `.select()` لسياسة `anon`، وتسجيل الأخطاء عبر `console.error`، ومعالجة خطأ Trigger قاعدة البيانات `Rate limit exceeded` برسالة التهدئة العربية)، و `queries.ts`: `getHomeStats`, `getHomeCategories(limit = 24)` (تستخدم `rpc("get_public_category_counts")` مع `cachedQuery`), `getHomeFeaturedTechnicians(limit = 6)`, `getSitemapEntries()` (مباشر دون `cachedQuery`).
    - `components/`: `HomeHero.tsx`, `HomeCategoriesSidebar.tsx`, `HomeCategoriesSection.tsx`, `HomeTechniciansSection.tsx`, `HomeContactSection.tsx`, `ContactForm.tsx`.
48. **`client-app/src/features/categories/`** (`Create/Verify`):
    - `types.ts`, `index.ts`, `utils.ts` (`getCategoryIcon`), و `queries.ts`: `getCategories`, `getCategoriesWithCounts` (تستخدم `rpc("get_public_category_counts")`), `getCategoryBySlug` (`tags: [category(slug), categories]`), `getCategoryAvailableAreas(categoryId, categorySlug?)` (تستخدم `rpc("get_category_available_areas")` بوسم `[category(slug), areas]`), و `getCategoryTechnicians` (يدعم `sort: "recent" | "rating"` في SQL مباشرة، ويفصل التصفح الحتمي المخبأ عندما `query === ""` عن البحث النصي المباشر بدون `unstable_cache` بحد `100` حرف وتعقيم `LIKE`).
    - `components/`: `CategoryCard.tsx`, `AllCategoriesGrid.tsx`, `CategoryHeader.tsx`, `CategoryTechniciansView.tsx` (الترقيم عبر `<Pagination PAGE_SIZE={12}>`), `CategoryFiltersModal.tsx`.
49. **`client-app/src/features/technicians/`** (`Create/Verify`):
    - `types.ts` (`PublicTechnician` شامل `category_slug`), `index.ts`, و `queries.ts`: `PUBLIC_TECHNICIAN_FIELDS` (17 عموداً مع `category_slug`), `getPublicTechnicianById` (تحقق `isValidUuid` + وسم `technician:<id>` + رمي الخطأ عند فشل DB), `getPublicTechniciansCount`, و `getRelatedPublicTechnicians(categoryId, excludeId, limit = 4, categorySlug?)` (وسم `category:<slug>` عند توفره مع fallback خارج الكاش).
    - `components/`: `TechnicianCard.tsx`, `TechnicianProfileView.tsx`, `StickyProfileBar.tsx`, `CompactRelatedTechnicians.tsx`, `TechnicianSidebar.tsx`, `TechnicianHeroImage.tsx`, `ImageViewer.tsx`, `ShareButtons.tsx`, `TechnicianContactCard.tsx`, `CopyPhoneButton.tsx`.
50. **`client-app/src/features/search/`** (`Create/Verify`):
    - `types.ts`, `utils.ts` (`buildSearchUrl`), `index.ts`, و `queries.ts`: `searchPublicTechnicians` (`sort: "recent" | "rating" | "name"`، `limit` افتراضي `20` ويمرر `/search` قيمة `100`، وعزل الاستعلامات ذات `query !== ""` خارج `unstable_cache` بحد `100` حرف مع `sanitizePostgrestOrToken` + `escapePostgrestLike` والاقتباس المزدوج في `resolveActiveTaxonomyId`), `getSearchFiltersData` (`categories` حد `200`، `areas` حد `500`), و `getSearchModalData` (وسوم `[categories, areas]`, `rpc("get_public_category_counts")`, وحد `1000` للفنيين).
    - `lib/search-engine.ts` (تطبيع الحروف العربية محلياً) و `hooks/` (`useSearchModal`, `useSearch`, `useSearchData` بكاش ذاكرة 5 دقائق, `useRecentSearches`).
    - `components/`: `HeaderSearchButton.tsx`, `SearchHeader.tsx`, `SearchFilters.tsx`, `SearchResults.tsx` (مع حالة فراغ مدمجة والترقيم بـ `PAGE_SIZE = 12`), `SearchModal.tsx`, `SearchSidebar.tsx`, `SearchResultRow.tsx`, `SearchResultsList.tsx`, `SearchEmptyState.tsx`, `SearchRecentSection.tsx`.
51. **`client-app/src/features/favorites/`** (`Create/Verify`):
    - `types.ts`, `index.ts` (تصدير الأنواع والـ hooks والمكونات فقط دون `queries.ts`), `lib/storage.ts`, و `queries.ts` (`getPublicTechniciansByIds` بفلترة `isValidUuid` وحد أقصى `100` معرف واستدعاء `Promise.all(validIds.map(getPublicTechnicianById))` لمنع انفجار مفاتيح `unstable_cache`).
    - `hooks/useFavorites.ts` (`useSyncExternalStore`) و `hooks/useFavoriteTechnicians.ts` (`fetchFavoriteTechnicians` عبر `GET /api/favorites` مع إزالة تكرار الطلبات المتزامنة وكاش ذاكرة 30 ثانية، وحظر تقليم `localStorage` إذا كان `res.success === false`).
    - `components/`: `FavoriteButton.tsx`, `FavoritesView.tsx`, `FavoritesHeader.tsx`, `FavoritesGrid.tsx`, `FavoritesEmptyState.tsx`, `FavoritesSync.tsx` (يتخطى الجلب داخل `/favorites`), `HeaderFavoriteLink.tsx`.
52. **`client-app/src/features/about/` و `legal/`** (`Create/Verify`):
    - `about/`: `index.ts` و `components/` (`AboutHero`, `AboutStory`, `AboutFeatures`, `AboutValues`, `AboutSuezPride`, `AboutCta`).
    - `legal/`: `data.ts` (`termsOfService`, `privacyPolicy`), `index.ts`, و `components/LegalPage.tsx`.
53. **`client-app/src/app/` (Thin Pages & Boundaries):**
    - `layout.tsx` (بدون `cookies()` ويلتف بـ `<ClientSessionProvider>`), `error.tsx`, `page.tsx`, `categories/page.tsx`, `categories/[slug]/page.tsx`, `technicians/[id]/page.tsx`, `favorites/page.tsx`, `search/page.tsx` (`force-dynamic` + `<Suspense>`), `(legal)/about/page.tsx` (مع Schema.org), `(legal)/terms/page.tsx`, `(legal)/privacy/page.tsx`, `not-found.tsx`, `loading.tsx`.
54. **ربط إبطال الكاش بين التطبيقات (`Cross-App Cache Producers`):**
    - استدعاء `revalidateClientTags` غير المانعة (Timeout 3s + `try/catch` صامت) داخل `admin-app` (`taxonomy`, `technicians`, `subscriptions`, `reviews`, `users`)، وتوثيق ربط تحديثات الصنايعي (`updateProfileAction` في `technician-app/src/features/dashboard/profile-actions.ts`) لإبطال وسوم `technician:<id>` و `category:<slug>` و `home:featured` (و `taxonomy:categories` عند تغيّر حالة الظهور) عبر `revalidateClientTags` عند التعديل.

---

##### معايير القبول وخطة التحقق للمجموعة 5 (Phase 5 Verification & Acceptance Plan):
* **فحص الأنواع وبناء الإنتاج الصامت:** تشغيل `cd client-app && npx tsc --noEmit && npm run lint && npm run build` بدون أخطاء.
* **فحص بوابة `AGENTS.md` (القسم 7):**
  - عدم وجود أي استيراد لـ `@/lib/supabase/*` أو `.from()` أو `.rpc()` داخل `src/app/` (عدا `route.ts`) أو `components/`.
  - خلو كافة الاستعلامات من `SELECT *` والالتزام بالأعمدة الصريحة، والاعتماد على `createPublicClient` (`ANON_KEY` فقط) و `cachedQuery` (رمي الأخطاء دون ابتلاعها) بدون `cookies()` أو `headers()` في مسارات التصفح العامة.
  - خلو المكونات من الألوان الخام أو `dark:` اليدوي، وألا يتجاوز أي ملف `.tsx` حد 300 سطر.
* **اختبارات أمان بوابة `/api/revalidate` و `/api/favorites` و `contact_messages`:**
  - إرجاع `500` عند غياب `REVALIDATION_SECRET`، و `401` عند فشل `timingSafeEqual`، و `400` عند فراغ `tags` أو تجاوز 30 وسماً، و `200` مع فك تشفير الوسوم العربية و `{ expire: 0 }` لـ `technician:*`.
  - إرجاع `503 { success: false }` من `/api/favorites` عند تعطل DB مع التأكد من **عدم** حذف مفضلات `localStorage` في المتصفح.
  - التحقق من `submitContactMessageAction`: صمت الـ Honeypot، تشديد `ALLOWED_SUBJECTS`، وصد الإدراج المتكرر (>3 رسائل خلال 10 دقائق لنفس الهاتف) عبر Trigger قاعدة البيانات.
* **تغطية الحالات الحدية (Edge Cases):**
  - إرجاع `notFound()` للفني غير الموجود/غير المعتمد/المنتهي أو المعرف غير المطابق لـ `isValidUuid` في `/technicians/[id]`.
  - ظهور حالة الفراغ وزر «عرض كل الصنايعية (مسح الفلاتر)» في `/search` (`SearchResults.tsx`) و `SearchEmptyState` في نافذة البحث السريع، وعدم تخزين نصوص `?q=` العشوائية في `unstable_cache`.
  - عرض الأيقونة/الأحرف الافتراضية للفني بدون صورة، وتطهير أرقام الهواتف المصرية بصيغها المختلفة.
* **تكامل الواجهة والموبايل:** منع تداخل الأشرطة المثبتة على الموبايل في صفحة البروفايل، وتحقيق حد `48px` (`min-h-12`) لأزرار الاتصال الأساسية.

---

#### المجموعة 6: مصادقة وتسجيل وتوثيق الصنايعي (technician-app: Phase 6)
55. **`technician-app/package.json`** (`Create/Verify`): حزم Next.js `16.4.6`, React `19.3.0`, TypeScript, Tailwind CSS v4 (`@tailwindcss/turbopack`), `@supabase/supabase-js`, `@supabase/ssr`, `browser-image-compression`, `lucide-react`, وحزم `@radix-ui/*` متوافقة مع `admin-app`.
56. **`technician-app/next.config.ts`** (`Create/Verify`): إعداد `experimental.serverActions.bodySizeLimit: '6mb'` و `images: { unoptimized: true, remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }] }` و `allowedDevOrigins` و `turbopack.rules`.
57. **`technician-app/src/app/globals.css`, `layout.tsx`, `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`** (`Create/Verify`): متغيرات الألوان الدلالية من `DESIGN.md`، `lang="ar" dir="rtl"`، خط Cairo، `Header` و `Footer` و `ThemeToggle`، ورابط العودة للدليل العام.
58. **`technician-app/src/proxy.ts`** (`Create/Verify`): تحديث الجلسة بكوكي معزول `sb-tech-auth` وحماية `/onboarding` و `/dashboard` عبر `supabase.auth.getUser()` مع فرض ترويسات `Cache-Control: no-store`.
59. **`technician-app/src/lib/`** (`Create/Verify`):
    - `supabase/client.ts` و `server.ts`: عميلا Supabase بكوكي معزول `sb-tech-auth`.
    - `storage.ts`: حدود `AVATARS_BUCKET_LIMIT_BYTES` (`500KB`) و `ID_CARDS_BUCKET_LIMIT_BYTES` (`500KB`) و `RECEIPTS_BUCKET_LIMIT_BYTES` (`750KB`)، وفحص `detectImageMimeFromBytes`، ودوال `uploadGeneratedImageWithPrefix`، `deleteUnreferencedStorageObject`، و `buildAvatarUrl`.
    - `image-compression.ts`: `compressImageForUpload` (`< 400KB` عبر `browser-image-compression`) مع رفض صيغ `HEIC/HEIF` بالهيدر الثنائي (`isHeicFile` / `hasHeicMagicBytes`).
    - `utils.ts`: `cn()`, `normalizeArabicDigits()`, `sanitizeEgyptianPhone()` (`01[0125]xxxxxxxx`), `sanitizeEgyptianWhatsapp()` (`201[0125]xxxxxxxx`), `formatEgyptianWhatsAppUrl()`, `formatPhoneNumber()`, `isValidUuid()`, `getCategoryColorVar()`, `formatArabicFullDate()`.
    - `constants.ts`, `cache-tags.ts`, `revalidate-client.ts`: ثوابت الإدارة والتحويل و `getTurnstileSiteKey()` و `buildTechnicianCacheTags()` و `revalidateClientTags()`.
60. **`technician-app/src/components/ui/` و `components/layout/`** (`Create/Verify`): مكونات الواجهة الصماء (`Avatar`, `AvatarPicker`, `Badge`, `Button`, `Card`, `Input`, `Select`, `Skeleton`, `Textarea`, `WhatsAppIcon`) ومكونات التخطيط (`Header`, `Footer`, `ThemeToggle`).
61. **`technician-app/src/features/auth/` و `src/app/(auth)/`** (`Create/Verify`):
    - `auth/`: `types.ts`, `queries.ts`, `server-guard.ts` (`requireVerifiedTechnicianAuth`, `requireOnboardedTechnician`, `requireUnboardedTechnician`, `requireVerifiedTechActionSession`), `auth-actions.ts`, `recovery-actions.ts`, `action-helpers.ts`, `email-validation.ts`, `hooks/` (`useGoogleSignIn`, `useTechSession`), `components/` (`TechAuthForm`, `TechAuthFeedbackBanners`, `ForgotPasswordForm`, `ResetPasswordForm`, `ResendConfirmationBox`, `RoleConflictCard`, `TurnstileWidget`, `AuthBenefitsPanel`, `HeaderSignOutButton`).
    - `(auth)/`: `login/page.tsx`, `forgot-password/page.tsx`, `reset-password/page.tsx`, `auth/callback/route.ts`, `auth/confirm/route.ts`, `auth/signout/route.ts` (مع فحص `is_email_verified()` و `1 Account = 1 Role` عبر `get_my_account_role()` و `TurnstileWidget` الاختياري عبر `NEXT_PUBLIC_TURNSTILE_SITE_KEY`).
62. **`technician-app/src/features/onboarding/` و `src/app/onboarding/page.tsx`** (`Create/Verify`):
    - `queries.ts` (`getOnboardingFormOptions`), `actions.ts` (`submitOnboardingAction` لرفع البطاقة `{user_id}/id-card-{uuid}.{ext}` والصورة الشخصية الاختيارية `{user_id}/avatar-{uuid}.{ext}` وإدراج سجل الصنايعي مع التراجع عن الملفات عند الفشل).
    - `components/`: `OnboardingForm.tsx`, `OnboardingContactFields.tsx`, `OnboardingGuideAside.tsx`, `IdCardUploader.tsx`, `IdCardPrivacyNotice.tsx` (بالإضافة لـ `AvatarPicker` الاختياري).

---

#### المجموعة 7: لوحة تحكم الصنايعي وتجديد الاشتراك (technician-app: Phase 7)
63. **`technician-app/src/features/dashboard/` المنطق والاستعلامات** (`Create/Verify`):
    - `queries.ts` (`getDashboardData`): جلب ملف الصنايعي والمهن والمناطق والباقات وسجل طلبات الاشتراك وإحصائيات التفاعل لآخر 30 يوماً (`technician_daily_stats`) والتقييمات المنشورة (`public_technician_reviews`) بأعمدة صريحة.
    - `profile-actions.ts` (`updateProfileAction`): تعديل البيانات المسموح بها والصورة الشخصية وإبطال كاش `client-app` عبر `revalidateClientTags(buildTechnicianCacheTags(...))`.
    - `verification-actions.ts` (`reuploadRejectedIdCardAction`): إعادة رفع صورة بطاقة مرفوضة بمسار `{user_id}/id-card-{uuid}.{ext}` مع حذف الملف المرفوض السابق.
    - `subscription-actions.ts` (`submitRenewalRequestAction`): رفع إيصال التحويل بمسار `{user_id}/receipt-{uuid}.{ext}` للباقة المختارة (`1m/3m/6m/1y`) مع احترام قيد `idx_one_pending_per_technician`.
    - `visibility.ts`, `analytics.ts`, `report-links.ts`: فحص شروط الظهور الخمسة (`computeVisibilityStatus`), سلسلة الـ 30 يوماً بتوقيت القاهرة وقاعدة `< 5` الهجينة (`buildEngagementSummary`), وروابط الإبلاغ عن التقييمات عبر واتساب (`buildReviewReportWhatsAppUrl`).
64. **`technician-app/src/features/dashboard/components/`** (`Create/Verify`): `DashboardView.tsx`, `DashboardNavRail.tsx`, `OverviewTab.tsx`, `VisibilityStatusCard.tsx`, `VisibilityConditionsList.tsx`, `OverviewQuickActionsCard.tsx`, `EngagementStatsCard.tsx`, `EngagementKpiStrip.tsx`, `EngagementDailyChart.tsx`, `EngagementRecentDaysList.tsx`, `ReviewsReadOnlyList.tsx`, `SubscriptionPlansSection.tsx`, `SubscriptionTransferCard.tsx`, `ReceiptUploadForm.tsx`, `ReceiptUploadLockNotice.tsx`, `SubscriptionHistoryCard.tsx`, `ProfileEditForm.tsx`, `ProfileAvatarPicker.tsx`, `ProfileIdentitySidebar.tsx`, `RejectedIdReuploadForm.tsx`, `ShareProfileButton.tsx`.
65. **`technician-app/src/app/dashboard/page.tsx`** (`Create/Verify`): صفحة رقيقة (`force-dynamic`) تتحقق عبر `requireOnboardedTechnician()` وتمرر `getDashboardData` وتبويب الرابط (`?tab=`) إلى `DashboardView`.

---

### Verification Plan

#### 1. الفحص الآلي للبناء والأنواع (Automated Build & Type Check)
قبل إغلاق أي مهمة، يُشترط اجتياز الفحص البرمجي بدون أي خطأ أو تحذير في التطبيق المستهدف:
*   في `admin-app`:
    ```bash
    cd admin-app && npm run build
    ```
*   في `client-app`:
    ```bash
    cd client-app && npm run build
    ```
*   في `technician-app`:
    ```bash
    cd technician-app && npm run build
    ```

#### 2. مصفوفة الاختبار اليدوي لكل مرحلة (Step-by-Step Manual Verification)
*   **المرحلة 0 (DB):** التحقق من ظهور الجداول الثمانية، الـ Views (`public_technicians` شامل `category_slug` و `public_technician_reviews`)، الـ RPCs، دوال التجميع الثلاث، تريجر `enforce_single_account_role` و `enforce_contact_message_rate_limit`، والـ Buckets الثلاثة في Supabase.
*   **المرحلة 1-4 (Admin App):** اختبار تسجيل دخول الأدمن، حماية `/(admin)/*` بـ `is_admin()`, إدارة المهن والمناطق، مراجعة البطاقات بـ Signed URLs، اعتماد وتفعيل الـ 30 يوماً التجريبية، واعتماد ورفض الإيصالات.
*   **المرحلة 5 (Client App):**
    - **المسار السعيد (Happy Path):** فتح المتصفح بدون تسجيل دخول (Incognito)، تصفح كروت الصنايعية المعتمدين والمشتركين فقط من View `public_technicians`، تجربة الفلترة بالمهنة والمنطقة والتصفح بدفعات 12 سجلاً، تجربة محرك البحث الشامل (`/search`)، واختبار نقر زر "اتصال" (`tel:`) وزر "واتساب" برابط دولي سليم (`https://wa.me/201...`)، واختبار نقر زر "انضم كصنايعي" للتحويل لبوابة الصنايعية (بورت 3002).
    - **حالات الحافة والتحقق البرمجي (Edge Cases & Invariants):**
      1. اختبار حالة الفراغ (Empty State): إدخال تصفية لمهنة أو منطقة لا تضم فنيين والتأكد من ظهور رسالة توجيهية عربية وزر لإلغاء الفلتر.
      2. اختبار تطهير أرقام الهواتف: التحقق بوحدات الاختبار من تحويل الأرقام المشرقية (`٠-٩` -> `0-9`) وحذف الصفر البادئ وبناء رابط واتساب دولي صحيح.
      3. اختبار الصورة والنبذة الفارغة (Null/Fallback): التأكد من عرض أيقونة الفني التلقائية عند غياب `avatar_url` ونص افتراضي للنبذة بدون كسر تخطيط الكارت.
      4. حدود الأخطاء (Error Boundary): التأكد من عرض صفحة `not-found.tsx` عند طلب فني غير موجود بالمعرف `[id]`، وصفحة الخطأ اللطيف `error.tsx` عند انقطاع الاتصال.
*   **المرحلة 6 (Technician Auth & Onboarding):** تسجيل حساب صنايعي عبر جوجل أو البريد (مع التحقق من رفض `admin`/`client` بـ `RoleConflictCard` و `TurnstileWidget` عند تفعيله)، ملء نموذج التسجيل مع الصورة الشخصية الاختيارية (`AvatarPicker`) وتصوير البطاقة (`IdCardUploader`)، والتأكد من رفض `HEIC` وضغط الصورة `< 400KB` ورفعها بمسار `{user_id}/id-card-{uuid}.{ext}` والتحويل لـ `/dashboard`.
*   **المرحلة 7 (Technician Dashboard):** التحقق من بطاقة الظهور ذات الـ 5 شروط وعدّاد الأيام، إحصائيات التفاعل وقاعدة `< 5` الهجينة، التقييمات للقراءة فقط ورابط الإبلاغ عبر واتساب، اختيار إحدى الباقات الأربع (`1m/3m/6m/1y`) ورفع الإيصال بمسار `{user_id}/receipt-{uuid}.{ext}` مع قفل `ReceiptUploadLockNotice`، وتجربة تعديل البيانات وتحديث كاش `client-app` عبر `revalidateClientTags`.

---

#### المجموعة 8: تحسين محركات البحث وتثبيت التطبيق (`client-app`: Phase 8 — SEO & PWA)
79. **`client-app/src/lib/constants.ts`** (`Modify`): إضافة `getSiteUrl()` المعتمدة على `NEXT_PUBLIC_SITE_URL` مع تنسيق عنوان نظيف خالٍ من الشرطة المائلة النهائية.
80. **`client-app/src/lib/seo.ts`** (`Create`): دوال بناء `JSON-LD` (`buildWebSiteJsonLd`, `buildBreadcrumbJsonLd`, `buildCollectionJsonLd`, `buildTechnicianJsonLd`) مع تعقيم `<` عبر `.replace(/</g, "\\u003c")` وحجب `aggregateRating` عند `reviews_count === 0`.
81. **`client-app/public/web-app-manifest-512x512.png`** (`Create`): صورة المشاركة الافتراضية (`DEFAULT_OG_IMAGE`) وأيقونة PWA الرئيسية.
82. **`client-app/src/features/home/queries.ts`** (`Modify`): إضافة `getSitemapEntries()` التي تستخدم `createPublicClient()` مباشرة (بدون `cachedQuery`) بأعمدة صريحة (`slug, created_at` و `id, created_at`) وحد `.limit(5000)`.
83. **`client-app/src/app/sitemap.ts` و `robots.ts`** (`Create`):
    - `sitemap.ts`: تصدير `export const revalidate = 86400` وإنتاج روابط الصفحات الثابتة والمهن (`encodeURIComponent(slug)`) والفنيين باستخدام `created_at` لـ `lastModified`.
    - `robots.ts`: السماح بزحف الدليل ومنع فهرسة `["/api/", "/search", "/favorites", "/offline", "/login", "/auth/", "/account", "/complete-profile", "/forgot-password", "/reset-password"]`.
84. **`client-app/src/app/layout.tsx` والصفحات العامة** (`Modify`):
    - إضافة `metadataBase`, `openGraph`, `twitter`, `viewport` (`themeColor` للوضعين), و `appleWebApp` في `layout.tsx`.
    - إضافة `alternates.canonical` و `JSON-LD` لـ `page.tsx`, `categories/page.tsx`, `categories/[slug]/page.tsx` (رابط canonical بدون `searchParams`), و `technicians/[id]/page.tsx` (مع صورة الفني في `openGraph`)، وإضافة `robots: { index: false, follow: false }` لـ `favorites/page.tsx`.
85. **`client-app/src/app/manifest.ts` و `offline/page.tsx` و `public/sw.js` و `next.config.ts`** (`Create/Modify`):
    - `manifest.ts`: ملف تعريف PWA عربي RTL بوضع `standalone` وأيقونات منفصلة (`purpose: "any"` و `purpose: "maskable"`).
    - `sw.js` و `offline/page.tsx`: كاش للأصول الثابتة وصفحة `/offline` فقط، وتمرير مباشر (Network-Only) لجميع طلبات `POST`, `/api/*`, `/auth/*`, `*.supabase.co`, و RSC/صفحات الفنيين؛ وضبط `Cache-Control: no-cache, no-store, must-revalidate` لـ `/sw.js` في `next.config.ts`.
86. **`client-app/src/lib/hooks/usePwaInstall.ts` و `InstallPromptBanner.tsx` و `FooterInstallButton.tsx`** (`Create/Modify`): شريط تثبيت رفيع مدمج في تدفق الصفحة أعلى `<Header />` يظهر في الصفحة الرئيسية (`/`) فقط مع زر دائم في الفوتر (`FooterInstallButton.tsx`)، بحالة تثبيت مشتركة (Singleton Store)، يدعم Android (`beforeinstallprompt`) وخطوات iOS Safari، مع حفظ إغلاق الشريط لمدة 14 يوماً في `localStorage` عبر `useLocalStorageStore`، وإخفائه في `standalone`.

---

#### المجموعة 9: تعديل الدستور، قاعدة البيانات، دخول العملاء والتقييمات (`supabase/`, Docs, `client-app`: Phase 9)
87. **`AGENTS.md`, `docs/CACHING.md`, `docs/SPEC.md` و `docs/SCHEMA.sql`** (`Modify`):
    - تحديث الدستور ووثائق المواصفات والكاش لإقرار خروج المنظومة من مرحلة الـ MVP، وتوثيق `proxy.ts` محصور النطاق في `client-app` (وتقييد `cookies()`/`headers()` بعيداً عن الدليل العام)، وتحديث قائمة ميزات `client-app` (`home, categories, technicians, search, favorites, about, legal, client-auth, reviews`) و `admin-app` (`messages, reviews, users`)، وتحديث `SCHEMA.sql` بجداول `contact_messages`, `client_profiles`, و `technician_reviews` ودوال `005–012`.
88. **`supabase/migrations/005_client_auth_and_reviews.sql`..`012_client_data_layer_hardening.sql`** (`Create` + تطبيق عبر `supabase`):
    - إنشاء `client_profiles` و `technician_reviews` مع القيد الفريد `UNIQUE (technician_id, user_id)` وقيود الطول والحظر.
    - إضافة `avg_rating` و `reviews_count` إلى `technicians` وتحديث View `public_technicians` (بإضافة `category_slug` في `012`) وإنشاء View `public_technician_reviews`.
    - إضافة Triggers الحماية (`protect_client_profile_fields`, `protect_technician_review_fields`, تحديث `protect_technician_fields`, وتريجر `enforce_single_account_role` الذري في `010`, وتريجر `enforce_contact_message_rate_limit` في `012`)، وإعادة ضبط `app.allow_rating_sync = 'off'` بأمان في `recalculate_technician_rating`.
    - تفعيل RLS الصارمة (`005`–`012`: منع `Self-Review`، ربط `INSERT` بـ JWT email verified، منع غير الحصري/المحظور من التقييم أو حذف التقييم المخفي)، ودوال التجميع (`get_public_category_counts`, `get_category_available_areas`, `get_technician_rating_breakdown`)، وفهارس `pg_trgm` و `idx_technicians_category_rating_sort`.
89. **`client-app/src/lib/supabase/client.ts` و `server.ts` و `src/proxy.ts`** (`Create`): عميلا `@supabase/ssr` باسم كوكي معزول `sb-client-auth`، مع `proxy.ts` محصور النطاق لتحديث الكوكي وإعادة توجيه غير المسجلين/غير المؤكدين دون استعلامات DB/RPC ودون مساس بالدليل العام.
90. **`client-app/src/lib/cache/` و `categories/queries.ts` و `search/queries.ts` و `api/revalidate/route.ts`** (`Modify`):
    - فك ارتباط `fetchCategoriesWithCounts` و `fetchSearchModalData` عن `CACHE_TAGS.homeFeatured`، وعزل `?q=` خارج `unstable_cache`، ورمي أخطاء DB داخل `cachedQuery`.
    - تحديث `/api/revalidate/route.ts` لاستخدام `{ expire: 0 }` مع وسوم `technician:*` و `"max"` مع وسوم القوائم.
91. **`client-app/src/lib/utils.ts` و `features/legal/data.ts`** (`Modify`): توحيد `sanitizeEgyptianPhone` / `normalizeArabicDigits` و `isValidUuid` و `escapePostgrestLike` و `sanitizePostgrestOrToken` وتحديث نص سياسة الخصوصية.
92. **`client-app/src/features/client-auth/` و مسارات المصادقة والحساب في `client-app/src/app/(auth)/` و `account/`** (`Create`):
    - `client-auth/`: `types.ts`, `sync-profile.ts` (`CLIENT_PROFILE_FIELDS` 10 أعمدة، `parseSafeRelativeUrl`، `profileSyncError`), `server-guard.ts` (`requireVerifiedClient`), `queries.ts` (`getCurrentClientProfile`, `getMyClientReviews`), `auth-actions.ts` (`signInWithPasswordAction`, `signUpWithPasswordAction` مع منع تسريب البريد المسجل), `profile-actions.ts` (`completeClientProfileAction`, `updateClientProfileAction` مع ترقيم إعادة تحقّق التقييمات), `recovery-actions.ts` (`resendConfirmationEmailAction`, `requestPasswordResetAction`, `updatePasswordAction`), `email-validation.ts` (`EMAIL_FORMAT_REGEX` + حظر النطاقات المؤقتة بدون DNS lookup), `action-helpers.ts` (`resolveSafeOrigin`, `mapAuthErrorMessage`), `hooks/` (`useClientSession`, `useClientSignOut`, `useGoogleSignIn`), و `components/` (`ClientSessionProvider`, `ClientAuthForm`, `ForgotPasswordForm`, `ResetPasswordForm`, `CompleteProfileForm`, `AccountProfileForm`, `HeaderAccountButton`).
    - المسارات: `(auth)/login/page.tsx`, `(auth)/forgot-password/page.tsx`, `(auth)/reset-password/page.tsx`, `(auth)/complete-profile/page.tsx`, `account/page.tsx` (`force-dynamic` + بطاقة خطأ استرداد), `(auth)/auth/callback/route.ts`, `(auth)/auth/confirm/route.ts` (`code` أو `token_hash` + `recovery`), `(auth)/auth/signout/route.ts` (`POST`).
93. **`client-app/src/features/reviews/` و `features/technicians/`** (`Create/Modify`):
    - تحديث `PublicTechnician` و `PUBLIC_TECHNICIAN_FIELDS` (17 عموداً مع `category_slug`, `avg_rating`, `reviews_count`) و `TechnicianCard.tsx` و `TechnicianProfileView.tsx`.
    - إنشاء `features/reviews/`: `types.ts`, `queries.ts` (`fetchTechnicianReviews` بأعمدة `PUBLIC_REVIEW_FIELDS` الـ 7 وحد `50`، و `fetchTechnicianRatingBreakdown`), `actions.ts` (`upsertReviewAction`, `deleteMyReviewAction` عبر `requireVerifiedClient` وبإبطال `category_slug` الموثوق من DB على السيرفر: `technician:<id>` بـ `{ expire: 0 }`، و `category:<slug>` و `home:featured` بـ `"max"`), `hooks/useMyTechnicianReview.ts` (يستهلك `useClientSession`), و `components/` (`RatingSummary.tsx`, `ReviewCard.tsx`, `ReviewForm.tsx`, `TechnicianReviewsSection.tsx`).

---

#### المجموعة 10: إدارة المستخدمين والإشراف على التقييمات (`admin-app`: Phase 10)
94. **`admin-app/src/lib/supabase/client.ts` و `server.ts` و `proxy.ts`** (`Modify`): عزل الكوكي باسم `sb-admin-auth` وتعديل `signOut()` في `proxy.ts` إلى `signOut({ scope: "local" })`.
95. **`admin-app/src/components/layout/sidebar/nav-items.ts`** (`Modify`): إضافة رابط «التقييمات» (`/reviews`) ورابط «المستخدمين» (`/users`).
96. **`admin-app/src/features/reviews/` و `app/(admin)/reviews/page.tsx`** (`Create`):
    - `types.ts`, `queries.ts` (جلب التقييمات مع اسم الفني واسم وبريد العميل بأعمدة صريحة), `actions.ts` (`toggleReviewStatusAction`, `deleteReviewAction` مع فحص `is_admin()` وإبطال الكاش عبر `revalidateClientTags`), و `components/` (`ReviewsManager.tsx`, `ReviewsTable.tsx`, `ReviewModerationModal.tsx`).
97. **`admin-app/src/features/users/` و `app/(admin)/users/page.tsx`** (`Create`):
    - `types.ts`, `queries.ts` (جلب `client_profiles` مع عدد التقييمات وتصفية بالبحث والحالة), `actions.ts` (`banClientAction`, `unbanClientAction`, `purgeClientUserAction` بدون `SERVICE_ROLE_KEY` مع إبطال كاش الفنيين المتأثرين عبر `revalidateClientTags`), و `components/` (`UsersManager.tsx`, `UsersTable.tsx`, `UserDetailsModal.tsx`).

---

#### 3. التحقق المطلوب للمراحل الجديدة (Phases 8–10 Verification Plan)
*   **Phase 8 (SEO & PWA):** فحص استجابات `/sitemap.xml`, `/robots.txt`, `/manifest.webmanifest`, وترويسة `/sw.js` (`Cache-Control: no-cache`)، والتحقق من عدم كاش طلبات `POST` في `sw.js`، ونجاح `cd client-app && npx tsc --noEmit && npm run build`.
*   **Phase 9 (DB & Client Auth/Reviews):** تطبيق `get_advisors` في Supabase (`security` و `performance`)، التحقق من بقاء مسارات الدليل العام في `client-app` ساكنة/ISR خالية من `cookies()`، اختبار حظر `admin`/`technician` في بوابة العملاء (`wrong_role_*`), رفض غير المؤكد بريدياً، حظر النطاقات المؤقتة، قيود `is_banned`/`is_deleted` وعدم تعديل/حذف التقييم المخفي، إبطال `updateClientProfileAction` لتقييمات العميل، وتدفق `/auth/confirm` (`recovery` + OTP).
*   **Phase 10 (Admin Users & Reviews):** التحقق من حظر/فك حظر وتطهير مستخدم في `/users`، وإخفاء/حذف تقييم في `/reviews` وانعكاسه الفوري في بروفايل الصنايعي بـ `client-app`، ونجاح `cd admin-app && npx tsc --noEmit && npm run build`.

--------------------------------------------------------------------------------

*Drafted with EGM*
