# دليل الصنايعية (Daleel Al-Sanay3ya) — Technical Design Document

*   **Author:** Shaban Aly
*   **Status:** In Review
*   **Date:** 2026-11-22

--------------------------------------------------------------------------------

## Overview

منصة دليل محلي رقمي تربط العميل بالصنايعي مباشرة عبر الاتصال الهاتفي (`tel:`) أو محادثات واتساب الفورية (`wa.me/`)، بنظام اشتراك شهري مسبق الدفع للصنايعي وتوثيق صارم للهوية الشخصية عبر فحص صورة البطاقة الشخصية (الوجه الأمامي فقط).

تم تصميم النظام بهندسة Monorepo بمستودع Git موحد يضم 3 تطبيقات مستقلة وبنية قاعدة البيانات:
1. `admin-app` (Port 3001): تطبيق Next.js مستقل للوحة الإدارة (تحكم بالمهن والمناطق، مراجعة وتوثيق البطاقات، وتأكيد الإيصالات والاشتراكات، وإضافة صنايعي إدارياً).
2. `client-app` (Port 3000): تطبيق Next.js (Mobile-First) موجه للعملاء فقط — تصفح وبحث وتواصل مباشر **بدون أي تسجيل دخول أو Auth أو حسابات مستخدمين نهائياً**، يقرأ حصراً من View `public_technicians`.
3. `technician-app` (Port 3002): تطبيق Next.js (Mobile-First) مستقل لبوابة الصنايعية — تسجيل الدخول (Google/Email)، إكمال البيانات وتصوير البطاقة، ولوحة متابعة وتجديد الاشتراك وتعديل البيانات.
4. `supabase/`: البنية التحتية لقاعدة البيانات، سياسات الأمان (RLS)، الدوال البرمجية (RPCs)، ومخازن الملفات (Storage Buckets).

### Architectural Conventions & Glossary
*   **RLS (Row Level Security):** سياسات أمان مشددة على مستوى محرك قاعدة بيانات PostgreSQL في Supabase لتقييد القراءة والكتابة بناءً على هوية المستخدم (`auth.uid()`).
*   **SECURITY DEFINER:** خاصية أمنية في دوال و views قاعدة البيانات تجعلها تُنفّذ بصلاحيات المالك (Schema Owner) بدلاً من المستخدم الحالي، مما يتيح للعميل العام قراءة بيانات الدليل المفلترة دون الحاجة لمنحه صلاحيات وصول مباشرة للجداول الحساسة.
*   **RPC (Remote Procedure Calls):** دوال مخزنة (Stored Functions) داخل قاعدة البيانات تُستدعى ذرياً لتنفيذ عمليات معقدة (مثل تمديد الاشتراكات واعتماد الإيصالات) بصلاحيات `SECURITY DEFINER`.
*   **Signed URLs:** روابط مشفرة مؤقتة ومحددة بوقت صلاحية من Supabase Storage لعرض الصور الحساسة من المخازن الخاصة (`id-cards` و `receipts`) للأدمن وصاحب الحساب فقط.
*   **Security Invariant (Admin App):** يطبق `admin-app` حماية صارمة على مستوى `src/middleware.ts` ومكون الـ Root Layout للتأكد من وجود معرف المستخدم في جدول `admin_users` عبر دالة `is_admin()`؛ وإذا فشل التحقق يتم إنهاء الجلسة فوراً وإعادة التوجيه لصفحة تسجيل الدخول.

--------------------------------------------------------------------------------

## The Problem

يعاني العملاء في المناطق والمحافظات من صعوبة العثور على صنايعية موثوقين ومتاحين في منطقتهم الجغرافية دون وسيط يفرض عمولات أو يعقد تجربة التواصل. في المقابل، يحتاج الحرفيون والصنايعيون إلى منصة وصول محلية بسيطة بدون تعقيدات تقنية تمنحهم اتصالات وطلبات مباشرة على أرقام هواتفهم وواتساب دون اقتطاع عمولة من أتعابهم.

بالإضافة إلى ذلك، فإن بوابات الدفع الإلكتروني التقليدية تفرض عوائق تسجيل ورسوماً مرتفعة لا تناسب طبيعة الحرفيين في مصر؛ لذا يعتمد الحل على التحويلات النقدية الشعبية الشائعة عبر محافظ الهواتف المحمولة والشبكة القومية للمدفوعات اللحظية (فودافون كاش وإنستاباي) مع آلية تدقيق إدارية آمنة ومحكمة.

--------------------------------------------------------------------------------

## Goals

*   **دليل عام فائق السرعة وخالٍ من الاحتكاك (Zero-Barrier Client Directory):** إتاحة تصفح وفلترة الصنايعية بحسب المهنة والمنطقة مع إمكانية الاتصال المباشر (`tel:`) أو فتح محادثة واتساب (`wa.me/201...`) بنقرة واحدة، دون إلزام العميل بإنشاء حساب أو تسجيل دخول. يتم جلب البيانات بحد أقصى 20 سجلاً لكل دفعة (`LIMIT 20`) مع زر "تحميل المزيد" (Load More) للدفعات التالية وترتيب حتمي ثابت (`ORDER BY created_at DESC`).
*   **عزل أمني صارم لبيانات العميل والدليل (Read Isolation):** حصر قراءة الدليل العام حصرياً من الـ View الآمن `public_technicians` الذي يعمل بسياق المالك (`security_invoker = false`)، لمنع تسريب مسارات البطاقات الشخصية (`id_card_path`) وحجب الحسابات غير الموثقة أو منتهية الاشتراك بشكل مطلق.
*   **تسجيل مبسط وتفعيل مجاني أولي (Streamlined Onboarding & Initial Trial):** توفير تسجيل دخول بضغطة زر عبر Google Sign-In أو البريد الإلكتروني، يليه نموذج إكمال بيانات من صفحة واحدة يدعم التقاط صورة وجه البطاقة مباشرة عبر كاميرا الموبايل مع ضغطها في المتصفح. وعند اعتماد البطاقة من الأدمن، يحصل الصنايعي على **فترة تجريبية مجانية أولى لمدة 30 يوماً تلقائياً** لتبسيط البدء دون عوائق دفع فورية.
*   **لوحة تحكم إدارية متكاملة (`admin-app`):** تمكين الإدارة من إدارة تصنيفات المهن والمناطق، ومراجعة صور البطاقات وإيصالات الدفع عبر روابط مؤقتة مشفرة (Signed URLs)، مع تمديد الاشتراكات تلقائياً عبر دوال قاعدة البيانات المعتمدة (RPCs) ومنع التمديد المزدوج برمجياً.
*   **معمارية برمجية قياسية (Feature-Based Architecture):** فصل صارم بين مكونات الواجهة الصماء (`src/components/ui/`) ومنطق الأعمال والبيانات (`queries.ts`, `actions.ts`, `storage.ts`) داخل مجلدات الميزات (`src/features/<feature>/`)، مع منع استدعاء عميل Supabase من داخل مكونات العرض.

--------------------------------------------------------------------------------

## Non-Goals

*(خارج نطاق النسخة الأولى MVP)*
*   **حسابات للعملاء:** لا يوجد تسجيل أو تسجيل دخول للعملاء العاديين (Guest-only).
*   **المحادثات الداخلية (In-App Chat):** التواصل يتم حصرياً عبر قنوات الهاتف والواتساب الرسمية الخارجية.
*   **التقييمات والتعليقات:** لا يوجد نظام مراجعات، نجوم، أو تعليقات للصنايعية لتفادي النزاعات والحسابات الوهمية في المرحلة الأولى.
*   **بوابات الدفع الإلكتروني التلقائية:** لا يوجد ربط مع Paymob أو Stripe؛ التحويل يدوي بالكامل وتفعيل الاشتراك يتم إدارياً.
*   **تعدد المناطق:** لا يُسمح للصنايعي باختيار أكثر من منطقة عمل واحدة في النسخة الأولى.
*   **رفع ظهر البطاقة:** يقتصر التوثيق على صورة وجه البطاقة الشخصية فقط.

--------------------------------------------------------------------------------

## Open Questions & Architectural Decisions Log

لا توجد نقاط معمارية عالقة حالياً؛ تم حسم جميع القرارات وتوثيقها كقواعد غير قابلة للتفاوض:
*   **Decision 1 (التوجيه بعد الدخول):** استخدام Middleware خفيف لتحديث الجلسات وحماية المسارات الخاصة (`/dashboard` و `/onboarding`)، مع فحص وجود سجل الصنايعي وتوجيهه داخل Server Components ومسار OAuth Callback (`/auth/callback/route.ts`).
*   **Decision 2 (منع تكرار طلبات الاشتراك المعلقة):** حماية مزدوجة عبر `UNIQUE INDEX` جزئي في قاعدة البيانات (`idx_one_pending_per_technician`) وتعطيل نموذج الرفع في الواجهة مع رسالة توضيحية للصنايعي.
*   **Decision 3 (رقم واتساب الإدارة):** اعتماده عبر متغير البيئة العام `NEXT_PUBLIC_ADMIN_WHATSAPP` بصيغة دولية بدون علامة `+` (مثل `2010xxxxxxxx`).
*   **Decision 4 (تخزين صور البروفايل):** تخزين المسار النسبي (`{user_id}/avatar.jpg`) وبناء الرابط العام في طبقة مساعدة مركزية `src/lib/storage.ts` عبر `buildAvatarUrl()`.
*   **Decision 5 (آلية رفع الصور وتسمية الملفات الفريدة):** 
    1. ضغط الصور الملتقطة بكاميرا الموبايل في المتصفح عبر Canvas إلى أبعاد أقصاها `1600px` وجودة `0.75` ليصبح الحجم أقل من `1.5MB`.
    2. اعتماد تسمية فريدة بختم زمني: `{user_id}/id_{timestamp}.jpg` للبطاقات و `{user_id}/receipt_{timestamp}.jpg` للإيصالات لضمان عمل شرط `IS DISTINCT FROM` في الـ Trigger تلقائياً عند إعادة الرفع.
    3. تمرير الملفات المضغوطة عبر Server Actions في `actions.ts` التي تستدعي `src/lib/storage.ts`.
    4. ضبط `experimental: { serverActions: { bodySizeLimit: '6mb' } }` في `next.config.ts` في كلا المشروعين لتجنب أخطاء HTTP 413.
*   **Decision 6 (تطهير والتحقق من أرقام الهواتف):** اعتماد دالة مركزية عند الإدخال تحول الأرقام المشرقية (`٠-٩`) إلى لاتينية (`0-9`)، وتزيل المسافات والصفر البادئ أو كود الدولة، وتتحقق بـ Regex من الرقم المصري (`^1[0125][0-9]{8}$`)، مع تخزين الرقم بصيغة `01xxxxxxxxx` وبناء روابط واتساب دائماً بصيغة `https://wa.me/201xxxxxxxxx`.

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

### 2. Dynamic PostgreSQL View (`public_technicians`) vs. Edge Caching / Materialized Views
*   **Option A (Rejected):** Materialized View أو طبقة كاش عبر Redis لقائمة الدليل.  
    *Pros:* استجابة أسرع قليلاً تحت ضغط آلاف الطلبات المتزامنة.  
    *Cons:* تعقيد مزامنة الكاش، وتأخير إخفاء الصنايعي عند إيقافه إدارياً أو انتهاء اشتراكه.  
    *Reason for Rejection:* رُفض هذا البديل لتجنب تعقيد إبطال الكاش غير المبرر في مرحلة MVP؛ الـ Dynamic View يوفر إيقافاً فورياً وظهوراً لحظياً مع فهارس جزئية كافية تماماً للأداء المطلوب.
*   **Option B (Selected):** إنشاء View ديناميكي `public_technicians` بسياق `SECURITY DEFINER` يضمن تطبيق الشروط الأمنية لحظياً.

### 3. Automated Payment Gateway (Stripe/Paymob) vs. Manual Transfer Receipts
*   **Option A (Rejected):** بوابات الدفع الإلكتروني التلقائية بالبطاقات البنكية.  
    *Pros:* تمديد آلي دون تدخل بشري.  
    *Cons:* رسوم عمولة مصرفية، عوائق فتح حسابات رسمية للحرفيين، ونفور الحرفيين من إدخال بيانات بطاقاتهم.  
    *Reason for Rejection:* رُفض هذا البديل تماشياً مع وثيقة `SPEC.md` وملاءمة لثقافة الدفع النقدي الشائعة لدى الحرفيين في مصر وتفادي تكاليف بوابات الدفع.
*   **Option B (Selected):** تحويل نقدي يدوي مباشر (فودافون كاش / إنستاباي) يعقبه رفع إشعار التحويل وتأكيد ذري إداري عبر RPC `approve_subscription_request`.

--------------------------------------------------------------------------------

## Risks & Mitigations

| المخاطرة وحالة الفشل | مستوى الخطورة | استراتيجية المعالجة والتفادي (Mitigation) |
|---|---|---|
| **تجاوز حجم صور الكاميرا لحد 5MB:** كاميرات الهواتف الحديثة تنتج صوراً بين 6MB إلى 15MB، مما يسبب رفض الرفع بـ HTTP 413. | عالي | ضغط الصورة في المتصفح عبر HTML Canvas (أقصى بُعد 1600px، جودة 75%) قبل الإرسال لتصبح أقل من 1.5MB، ورفع حد الـ Server Actions إلى 6MB في `next.config.ts`. |
| **استعلامات الدليل غير المحدودة (DoS/Memory Bloat):** جلب كامل جدول الصنايعية يستهلك ذاكرة الموبايل ويجهد قاعدة البيانات. | عالي | إلزام الترقيم بـ 20 سجلاً لكل دفعة (`LIMIT 20`) وزر "تحميل المزيد" مع ترتيب حتمي تنازلي (`ORDER BY created_at DESC`). |
| **تراكم الملفات المعلقة (Storage Orphans):** نجاح رفع الصورة إلى التخزين وفشل إضافة السجل في قاعدة البيانات لسبب طارئ. | متوسط | معالجة العمليات داخل try/catch في Server Actions لحذف الملف في حال فشل إدراج السجل في قاعدة البيانات، مع دعم التدقيق الدوري. |
| **التمديد المزدوج للاشتراك (Double Extension Concurrency):** قيام الأدمن بتمديد يدوي لصنايعي بينما يوجد له طلب إيصال معلق. | متوسط | فحص برمجي صارم داخل Server Action في `admin-app` قبل تشغيل RPC يرفض التمديد اليدوي مع إظهار شارة تحذيرية في الواجهة لتوجيه الأدمن لاعتماد الإيصال المعلق مباشرة. |

--------------------------------------------------------------------------------

## Critical User Journeys (CUJs)

### CUJ 1: تصفح العميل للدليل والاتصال المباشر (Guest Directory Journey)
*   **Given**: عميل يفتح المنصة عبر هاتفه المحمول دون تسجيل دخول.
*   **When**: يختار مهنة معينة أو منطقة (أو كلاهما معاً) من شريط الفلاتر.
*   **Then**:
    1. يستعلم النظام من الـ View `public_technicians` بحد أقصى 20 سجلاً (`LIMIT 20`) مرتبة تنازلياً حسب تاريخ التسجيل (`created_at DESC`).
    2. في حال وجود نتائج: تُعرض كروت الصنايعية المؤهلين فقط متضمنة الصورة، الاسم، المهنة، المنطقة، ونبذة مختصرة، مع زر "اتصال" (`tel:01xxxxxxxxx`) وزر "واتساب" برابط دولي مطهر (`https://wa.me/201xxxxxxxxx`).
    3. في حال وجود أكثر من 20 صنايعياً: يظهر زر "تحميل المزيد" (Load More) أسفل القائمة لجلب الدفعة التالية بتمرير `offset` مع مؤشر تحميل خفيف.
    4. في حال عدم وجود نتائج: يُعرض كارت الفراغ (Empty State) في المنتصف بأيقونة بحث ورسالة توضيحية وزر ثانوي "عرض كل المناطق".
    5. النقر على كارت الصنايعي يفتح صفحة البروفايل الكاملة `/technicians/[id]` مع شريط تواصل ثابت أسفل الشاشة على الموبايل.

### CUJ 2: تسجيل الصنايعي الجديد وإكمال التوثيق (Technician Onboarding)
*   **Given**: حرفي يزور صفحة الدخول `/login`.
*   **When**: يسجل دخوله بحساب جوجل أو البريد الإلكتروني، ويملأ نموذج صفحة `/onboarding` (الاسم، المهنة، المنطقة، الهاتف، الواتساب، النبذة) ويلتقط صورة وجه البطاقة بكاميرا الموبايل.
*   **Then**:
    1. يطهر النظام أرقام الهاتف والواتساب ويتحقق من صحتها بصيغة 10 أرقام قياسية (`1xxxxxxxxx`).
    2. يقوم المتصفح بضغط صورة البطاقة تلقائياً عبر Canvas لتصبح أقل من 1.5MB.
    3. تُرفع الصورة عبر Server Action إلى المخزن الخاص `id-cards` تحت مسار ديناميكي فريد بختم زمني `{user_id}/id_{timestamp}.jpg`.
    4. يُدرج سجل جديد في جدول `technicians` بحالة `verification_status = 'pending'` و `subscription_ends_at = NULL`.
    5. يُعاد توجيه الصنايعي فوراً إلى لوحة التحكم `/dashboard` حيث تظهر له بطاقة الحالة "طلبك قيد المراجعة".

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
    1. تظهر بطاقة الحالة بلون التنبيه (`bg-danger`) موضحة "تم رفض طلب التوثيق" مع عرض نص سبب الرفض بوضوح.
    2. يُعاد فك قفل صندوق رفع البطاقة تلقائياً ليتمكن الصنايعي من تصوير بطاقته مجدداً.
    3. عند رفع صورة جديدة بمسار زمني فريد جديد `{user_id}/id_{timestamp}.jpg`، يتحقق شرط `NEW.id_card_path IS DISTINCT FROM OLD.id_card_path`، فيقوم الـ Trigger `trg_protect_technician_fields` تلقائياً بإعادة الحالة إلى `pending` ومسح `rejection_reason`.

### CUJ 4: تجديد الاشتراك برفع الإيصال واعتماده (Receipt Renewal & Admin Approval)
*   **Given**: صنايعي موثق تنتهي فترة اشتراكه قريباً أو انتهت بالفعل، ويظهر له في لوحة التحكم كارت معلومات الاشتراك موضحاً به قيمة التجديد الشهرية وأرقام التحويل المعتمدة (فودافون كاش وإنستاباي).
*   **When**: يقوم بالتحويل ويرفع صورة إشعار الدفع مع ملاحظة اختيارية عبر نموذج التجديد في `/dashboard`.
*   **Then**:
    1. تُضغط الصورة وتُرفع بمسار زمني جديد `{user_id}/receipt_{timestamp}.jpg` إلى المخزن الخاص `receipts`، ويُضاف سجل إلى جدول `subscription_requests` بحالة `pending`.
    2. يُخفى نموذج الرفع ويظهر تنبيه "طلبك قيد المراجعة" تماشياً مع الـ Index `idx_one_pending_per_technician`.
    3. يظهر الطلب في تبويب "طلبات الإيصالات المعلقة" في `admin-app`.
    4. عند ضغط الأدمن على "قبول وتمديد 30 يوم"، يُستدعى RPC `approve_subscription_request` ذرياً ليحدّث حالة الطلب إلى `approved` ويمد تاريخ انتهاء الاشتراك 30 يوماً إضافية.

### CUJ 4b: رفض إيصال التحويل وإعادة الرفع (Receipt Rejection & Resubmission)
*   **Given**: أدمن يرفض إيصالاً غير صالح عبر دالة `reject_subscription_request` مع كتابة ملاحظة توضيحية (`admin_note`).
*   **When**: يفتح الصنايعي لوحة التحكم `/dashboard`.
*   **Then**:
    1. يظهر الطلب في سجل الطلبات بحالة "مرفوض" مع عرض ملاحظة الأدمن التوضيحية.
    2. يُعاد فك قفل نموذج رفع الإيصال تلقائياً لزوال حالة `pending`.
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

--------------------------------------------------------------------------------


## Technical Plan (Architecture)

### 1. High-Level Architecture Overview
يتكون النظام من 3 تطبيقات Next.js منفصلة تحت مستودع Monorepo واحد، تشترك في نفس قاعدة بيانات Supabase ونفس مخازن الملفات وإعدادات الـ Tailwind CSS v4 ونظام التصميم:

```mermaid
graph TD
    subgraph Clients["المستخدمون"]
        Guest["العميل الزائر (موبايل / ديسكتوب)"]
        Tech["الصنايعي (موبايل)"]
        Admin["الأدمن (لوحة التحكم)"]
    end

    subgraph ClientApp["client-app (Next.js - Port 3000)"]
        PublicDir["الدليل العام: / & /technicians/[id]<br/>(Thin Pages + features/directory/)"]
        NoAuth["خالٍ تماماً من Auth أو جلسات المستخدمين<br/>(كاش عالي وسرعة فائقة)"]
    end

    subgraph TechApp["technician-app (Next.js - Port 3002)"]
        TechAuth["المصادقة: /login & /auth/callback<br/>(Google + Email)"]
        TechOnboard["التسجيل ورفع البطاقة: /onboarding<br/>(Image Compression & Uploader)"]
        TechDash["لوحة التحكم: /dashboard<br/>(StatusCard + RenewalSection + EditProfile)"]
        TechProxy["src/proxy.ts<br/>(Session Refresh & Route Guards)"]
    end

    subgraph AdminApp["admin-app (Next.js - Port 3001)"]
        AdminAuth["دخول الأدمن: /login"]
        AdminPages["الإدارة: /overview, /technicians,<br/>/subscriptions, /taxonomy"]
        AdminProxy["src/proxy.ts<br/>(Session & is_admin Check)"]
    end

    subgraph SupabasePlatform["Supabase Platform (DB & Storage)"]
        PublicView[("View: public_technicians<br/>(SECURITY DEFINER)")]
        Tables[("PostgreSQL Tables:<br/>technicians, categories, areas,<br/>subscription_requests, admin_users")]
        RPCs["RPC Functions:<br/>approve_technician<br/>extend_technician_subscription<br/>approve_subscription_request<br/>reject_subscription_request<br/>admin_create_technician"]
        Buckets["Storage Buckets:<br/>avatars (Public)<br/>id-cards (Private)<br/>receipts (Private)"]
    end

    Guest -->|تصفح وفلترة بدون حساب| PublicDir
    PublicDir -->|قراءة فقط بدون Auth| PublicView
    PublicView -->|عزل مسار البطاقات وتصفية النشطين| Tables

    Tech -->|دخول بجوجل / بريد| TechAuth
    TechAuth -->|تسجيل ورفع البطاقة| TechOnboard
    TechOnboard -->|إكمال البيانات| TechDash
    TechDash -->|Server Actions| Tables
    TechDash -->|رفع صور مضغوطة| Buckets

    Admin -->|دخول بالبريد| AdminAuth
    AdminAuth -->|فحص جدول admin_users| Tables
    AdminPages -->|Server Actions & RPCs| RPCs
    AdminPages -->|معاينة بـ Signed URLs| Buckets
    RPCs -->|تعديل ذري للاشتراك والتوثيق| Tables
```

---

### 2. Feature-Based Architecture & Boundaries
تطبيقاً للقواعد الصارمة المعتمدة في [AGENTS.md](file:///e:/My-Projects-New/daleel-al-sanay3ya/AGENTS.md#L23-L69)، يُقسَّم الكود بالكامل داخل مجلدات ميزات (`src/features/<feature>/`) مع عزل مطلق لمنطق الاتصال بالبيانات عن واجهات المستخدم:

#### قواعد الفصل الإلزامية:
1. **ممنوع استيراد عميل Supabase داخل مكونات الواجهة (`components/`):** تستقبل المكونات بياناتها كـ `props` وتنفذ العمليات باستدعاء دوال خادمة (`Server Actions`) فقط.
2. **`queries.ts` (Server-side Reads Only):** يستورد `createServerClient` لجلب البيانات فقط داخل Server Components.
3. **`actions.ts` (Server Actions Writes):** يحتوي على `"use server"` لمعالجة إرسال النماذج، التحقق من المدخلات، استدعاء الـ RPCs، وتحديث مسارات الكاش عبر `revalidatePath`.
4. **`src/lib/storage.ts`:** المصدر الحصري لعمليات التخزين: بناء الروابط العامة للصور الشخصية (`buildAvatarUrl`)، وتوليد الروابط المؤقتة المشفرة (`getSignedUrl`) للبطاقات والإيصالات.
5. **صفحات التطبيق (`src/app/**/page.tsx`):** صفحات رقيقة جداً (Thin Pages) تجلب البيانات عبر استدعاء دوال `queries.ts` وتمررها للمكون الرئيسي للميزة مباشرة دون كتابة كود JSX ممتد.
6. **المكونات الصماء (`src/components/ui/`):** مكونات واجهة بحتة قابلة لإعادة الاستخدام (Button, Input, Badge, Modal, Toast) خالية تماماً من منطق الأعمال وقواعد البيانات.

#### مجلدات الميزات وهيكلية الملفات:
```text
admin-app/src/
├── proxy.ts                       # التحقق من الجلسة والصلاحية عبر is_admin()
├── app/
│   ├── layout.tsx                 # lang="ar" dir="rtl" + خط Cairo + globals.css
│   ├── login/page.tsx             # صفحة دخول الأدمن (Thin Page)
│   └── (admin)/                   # مسارات محمية بقائمة جانبية
│       ├── layout.tsx             # Sidebar + ThemeToggle
│       ├── page.tsx               # لوحة الإحصائيات العامة (Overview)
│       ├── technicians/page.tsx   # قائمة التوثيق وفحص البطاقات
│       ├── subscriptions/page.tsx # طلبات الإيصالات وتمديد الاشتراكات
│       └── taxonomy/page.tsx      # تصنيفات المهن والمناطق
├── features/
│   ├── auth/                      # actions.ts, queries.ts, components/LoginForm.tsx
│   ├── overview/                  # queries.ts, components/OverviewCards.tsx
│   ├── taxonomy/                  # queries.ts, actions.ts, components/TaxonomyManager.tsx
│   ├── technicians/               # queries.ts, actions.ts, components/TechniciansList.tsx, components/VerificationModal.tsx
│   └── subscriptions/             # queries.ts, actions.ts, components/SubscriptionsList.tsx, components/ReceiptModal.tsx
├── components/
│   ├── ui/                        # Button, Input, Badge, Modal, Toast
│   └── layout/                    # Sidebar.tsx, ThemeToggle.tsx
└── lib/
    ├── supabase/                  # client.ts (Browser), server.ts (Server Component/Action)
    ├── storage.ts                 # getSignedUrl()
    └── utils.ts                   # دوال المساعدة وتنسيق التواريخ

client-app/src/
├── app/
│   ├── layout.tsx                 # lang="ar" dir="rtl" + خط Cairo + globals.css + Header + Footer + MobileBottomNav
│   ├── page.tsx                   # الصفحة الرئيسية (Hero + Categories + Featured Technicians)
│   ├── search/page.tsx            # صفحة البحث الشامل التفاعلية مع دعم الفلاتر والـ URL searchParams
│   ├── categories/page.tsx        # شبكة جميع المهن والتصنيفات
│   ├── categories/[slug]/page.tsx # صفحة مهنة محددة مع فلاتر المناطق وقائمة الصنايعية
│   ├── technicians/[id]/page.tsx  # بروفايل الصنايعي الكامل مع شريط التواصل السريع
│   ├── about/page.tsx             # صفحة التعريف بمبادرة شباب السويس وبيانات Schema.org المنظمة
│   ├── terms/page.tsx             # صفحة الشروط والأحكام
│   └── privacy/page.tsx           # صفحة سياسة الخصوصية
├── features/
│   ├── home/                      # queries.ts, components/ (HomeHero, HomeCategoriesSidebar, HomeTechniciansSection...)
│   ├── categories/                # queries.ts, components/ (CategoryCard, AllCategoriesGrid, CategoryHeader, CategoryTechniciansView)
│   ├── technicians/               # queries.ts, types.ts, components/ (TechnicianCard, TechnicianProfileView, StickyProfileBar, CompactRelatedTechnicians, TechnicianSidebar, ImageViewer, ShareButtons...)
│   └── search/                    # queries/search-engine, types.ts, components/ (SearchHeader, SearchFilters, SearchResults, SearchModal, SearchSidebar...)
├── components/
│   ├── ui/                        # Button, Badge, Card, Skeleton, Input, Select, Avatar, Separator (Radix + Semantic Tokens)
│   └── layout/                    # Header.tsx (مع زر انضم كصنايعي لبورت 3002), Footer.tsx, MobileBottomNav.tsx, FloatingWhatsAppButton.tsx, ScrollToTopButton.tsx, ThemeToggle.tsx
└── lib/
    ├── supabase/                  # server.ts (createPublicServerClient للقراءة الحصرية من public_technicians بدون Auth)
    ├── storage.ts                 # buildAvatarUrl() لصور البروفايل العامة
    ├── constants.ts               # APP_NAME, ITEMS_PER_PAGE, getAdminContact(), getTechnicianPortalUrl()
    └── utils.ts                   # formatTelUrl(), formatEgyptianWhatsAppUrl(), formatPhoneNumber(), getCategoryColor()

technician-app/src/
├── proxy.ts                       # تحديث الجلسات وحماية /dashboard و /onboarding
├── app/
│   ├── layout.tsx                 # lang="ar" dir="rtl" + خط Cairo + globals.css
│   ├── login/page.tsx             # دخول الصنايعية (Google + Email)
│   ├── onboarding/page.tsx        # استكمال البيانات وتصوير البطاقة
│   ├── auth/callback/route.ts     # مسار استقبال رد Google OAuth والتوجيه الذكي
│   └── (dashboard)/
│       └── dashboard/page.tsx     # لوحة تحكم الصنايعي وتجديد الاشتراك
├── features/
│   ├── auth/                      # actions.ts, components/LoginForm.tsx
│   ├── onboarding/                # queries.ts, actions.ts, components/OnboardingForm.tsx, components/ImageUploader.tsx
│   └── dashboard/                 # queries.ts, actions.ts, components/StatusCard.tsx, components/RenewalSection.tsx, components/EditProfileForm.tsx
├── components/
│   ├── ui/                        # Button, Input, Badge, Toast, Skeleton
│   └── layout/                    # Header.tsx, ThemeToggle.tsx
└── lib/
    ├── supabase/                  # client.ts, server.ts
    ├── storage.ts                 # buildAvatarUrl(), getSignedUrl()
    ├── phone.ts                   # sanitizePhoneNumber(), buildWhatsAppLink()
    ├── image.ts                   # ضغط الصور بالمتصفح Canvas (< 400KB)
    └── utils.ts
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

    categories ||--o{ technicians : "belongs to"
    areas ||--o{ technicians : "serves in"
    technicians ||--o{ subscription_requests : "submits"
```

#### العقود والمعايير الإلزامية:
1. **الـ View العام (`public_technicians`):**
   - يعمل بسياق `SECURITY DEFINER` (صلاحيات المالك لتجاوز RLS بأمان).
   - لا يحتوي إطلاقاً على حقل `id_card_path` أو معرفات المستخدمين الخاصة `user_id`.
   - يدمج أسماء المهن والمناطق النشطة (`c.is_active = true AND a.is_active = true`).
   - يُطبّق فلترة صارمة: `verification_status = 'approved' AND is_active = true AND subscription_ends_at > now()`.
2. **فهارس الأداء ومنع التضارب:**
   - `idx_technicians_directory`: فهرس مركب جزئي على `(category_id, area_id)` للصنايعية المعتمدين والنشطين فقط.
   - `idx_one_pending_per_technician`: فهرس فريد جزئي (`UNIQUE INDEX`) على `subscription_requests(technician_id)` بشرط `WHERE status = 'pending'` لمنع تكرار إرسال طلبات الإيصالات.
3. **التريجر الحامي (`trg_protect_technician_fields`):**
   - يقفل تعديل `id_card_path` نهائياً بعد اعتماد الحساب (`approved`).
   - يمنع الصنايعي من تعديل `is_active` أو `subscription_ends_at` أو `user_id`.
   - عند إعادة رفع بطاقة جديدة بحساب مرفوض (`rejected`)، إذا كان `NEW.id_card_path IS DISTINCT FROM OLD.id_card_path`، يُعيد الحالة تلقائياً إلى `pending` ويصفر `rejection_reason`.

---

### 4. Storage Architecture & Image Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Tech as الصنايعي (الموبايل)
    participant UI as ImageUploader (Client Component)
    participant Action as actions.ts (Server Action)
    participant Storage as Supabase Storage (Private)
    participant DB as PostgreSQL (technicians)

    Tech->>UI: التقاط صورة البطاقة بالكاميرا
    UI->>UI: ضغط الصورة عبر HTML Canvas (< 1.5MB)
    UI->>Action: إرسال FormData بالملف المضغوط
    Action->>Action: توليد مسار فريد: {user_id}/id_{timestamp}.jpg
    Action->>Storage: رفع الملف إلى Private Bucket (id-cards)
    Storage-->>Action: تأكيد الرفع بنجاح
    Action->>DB: تحديث/إدراج id_card_path
    alt نجاح إدراج قاعدة البيانات
        DB-->>Action: تم الحفظ
        Action-->>UI: نجاح التوثيق والتحويل لـ /dashboard
    else فشل في قاعدة البيانات
        DB-->>Action: خطأ (Validation / Constraint)
        Action->>Storage: حذف الكائن المعلق (Rollback Orphan Object)
        Action-->>UI: إظهار رسالة خطأ واضحة
    end
```

#### مواصفات المخازن وسياسات الوصول:
*   **`avatars` (Public):** لصور البروفايل الشخصية (حد أقصى 2MB). متاح للقراءة العامة بدون تشفير. الرابط العام يُبنى برمجياً عبر `${SUPABASE_URL}/storage/v1/object/public/avatars/${avatar_url}`.
*   **`id-cards` (Private):** لصور البطاقات الشخصية (حد أقصى 5MB). يُقفل الوصول العام كلياً؛ ولا يُقرأ إلا عبر Signed URLs مؤقتة (صلاحية 5 دقائق) مقتصرة على الأدمن أو صاحب الحساب.
*   **`receipts` (Private):** لإيصالات التحويل (حد أقصى 5MB). وصول مقيد حصرياً عبر Signed URLs للأدمن وصاحب الحساب، ومحمي من الحذف والتعديل بعد الرفع.

---

### 5. Routing, Auth & Session Matrix
الجدول التالي يحدد بدقة سلوك التوجيه والحماية عبر التطبيقات الثلاثة:

| التطبيق | المسار المطلوب | حالة الجلسة (Auth Session) | حالة الحساب في DB | السلوك والتوجيه (Routing Behavior) |
|---|---|---|---|---|
| **client-app (3000)** | `/` و `/technicians/[id]` | زائر مجهول أو أي شخص | غير مؤثر | يُسمح بالوصول الكامل وعرض الدليل العام بدون تسجيل أو Auth نهائياً. |
| **technician-app (3002)** | `/login` | غير مسجل | غير مؤثر | يُعرض نموذج دخول الصنايعي (Google + Email/Password). |
| **technician-app (3002)** | `/login` | مسجل دخول | لديه سجل في `technicians` | توجيه تلقائي فوري إلى `/dashboard`. |
| **technician-app (3002)** | `/login` | مسجل دخول | لا يوجد سجل في `technicians` | توجيه تلقائي فوري إلى `/onboarding`. |
| **technician-app (3002)** | `/onboarding` | غير مسجل | غير مؤثر | حماية الـ Proxy: توجيه فوري إلى `/login`. |
| **technician-app (3002)** | `/onboarding` | مسجل دخول | لديه سجل في `technicians` | توجيه فوري إلى `/dashboard` (منع إعادة ملء النموذج). |
| **technician-app (3002)** | `/onboarding` | مسجل دخول | لا يوجد سجل في `technicians` | يُسمح بالوصول لإكمال البيانات وتصوير البطاقة. |
| **technician-app (3002)** | `/dashboard` | غير مسجل | غير مؤثر | حماية الـ Proxy: توجيه فوري إلى `/login`. |
| **technician-app (3002)** | `/dashboard` | مسجل دخول | لا يوجد سجل في `technicians` | توجيه فوري إلى `/onboarding` لإكمال التسجيل أولاً. |
| **technician-app (3002)** | `/dashboard` | مسجل دخول | لديه سجل في `technicians` | يُسمح بالوصول للوحة التحكم وعرض بطاقة الحالة وتجديد الاشتراك. |
| **technician-app (3002)** | `/auth/callback` | أثناء استلام OAuth Code | فحص جدول `technicians` | تبادل الـ Code بجلسة؛ إذا وُجد بروفايل يوجه لـ `/dashboard`، وإلا لـ `/onboarding`. |
| **admin-app (3001)** | `/login` | غير مسجل | غير مؤثر | يُعرض نموذج دخول الأدمن بالبريد وكلمة المرور. |
| **admin-app (3001)** | `/(admin)/*` | غير مسجل | غير مؤثر | حماية الـ Proxy: توجيه فوري إلى `/login`. |
| **admin-app (3001)** | `/(admin)/*` | مسجل دخول | معرفه غير مسجل في `admin_users` | إنهاء الجلسة فوراً وتوجيهه إلى `/login` مع رسالة "غير مصرح". |
| **admin-app (3001)** | `/(admin)/*` | مسجل دخول | معرفه مسجل في `admin_users` | يُسمح بالدخول للوحة التحكم الإدارية. |

---

### 6. Security Invariants & Concurrency Guards
1. **التحقق من صحة أرقام الهواتف:**
   - تطبيق دالة `sanitizePhoneNumber` عند الإدخال: تحويل الأرقام المشرقية (`٠-٩`) للاتينية، وإزالة الفواصل والرموز، والتحقق بـ Regex للرقم المصري (`^1[0125][0-9]{8}$`).
   - روابط واتساب تُبنى بصيغة موحدة دولياً: `https://wa.me/20${cleanNumber}` دون الصفر البادئ.
2. **منع التمديد المزدوج للاشتراكات:**
   - داخل `features/technicians/actions.ts`، قبل تنفيذ تمديد اشتراك يدوي، يتم الاستعلام عن `subscription_requests`؛ إذا وُجد طلب بحالة `pending` لنفس الصنايعي، يُرفض التمديد اليدوي فوراً مع رسالة خطأ صريحة للأدمن.
   - في دالة `approve_subscription_request`، يتم تنفيذ استعلام القفل `FOR UPDATE` على سجل الطلب لضمان معالجته مرة واحدة فقط ومنع سباق العمليات (Race Conditions).
3. **حماية التخزين من تجاوز السعة:**
   - ضغط الصور محلياً عبر Canvas في المتصفح قبل الرفع ليصبح حجم الملف أقل من `1.5MB`.
   - ضبط سقف حمولة الـ Server Actions في `next.config.ts` على `6mb`:
     ```ts
     // next.config.ts في المشروعين
     const nextConfig = {
       experimental: {
         serverActions: {
           bodySizeLimit: '6mb',
         },
       },
       images: {
         remotePatterns: [
           {
             protocol: 'https',
             hostname: '*.supabase.co',
             pathname: '/storage/v1/object/public/**',
           },
         ],
       },
     };
     ```


--------------------------------------------------------------------------------

## Non-Functional Requirements

### 1. Security & Privacy
*   **عزل بيانات التوثيق والهوية (ID Privacy):** صور البطاقات الشخصية (`id-cards`) وإيصالات التحويل (`receipts`) مخزنة في مخازن سحابية خاصة (Private Buckets) ومحمية بسياسات RLS مشددة، ولا تُعرض في المتصفح إلا عبر روابط مشفرة مؤقتة (Signed URLs) بصلاحية محددة بـ 5 دقائق للأدمن وصاحب الحساب فقط.
*   **حماية الدليل من تسريب البيانات الحساسة (Read Isolation):** الزوار والعملاء في `client-app` لا يمتلكون أي صلاحية قراءة مباشرة على جدول `technicians`. تتم القراءة حصرياً عبر الـ View `public_technicians` الذي يعمل بسياق المالك (`SECURITY DEFINER`) ومجرد تماماً من مسارات البطاقات ومعرفات الحسابات الخاصة.
*   **التحكم في الصلاحيات (RBAC & Route Protection):** لوحة الإدارة `admin-app` محمية عبر فحص جدول `admin_users` بدالة `is_admin()` على مستوى `src/middleware.ts` وخادم التطبيق، ويُطرد أي حساب لا يحمل صفة الأدمن فوراً.

### 2. Performance & Mobile Optimization
*   **ضغط الصور على العميل (Client Canvas Compression):** تُلتقط صور البطاقات والإيصالات عبر كاميرا الهاتف وتُضغط تلقائياً في المتصفح عبر HTML Canvas (أبعاد قصوى 1600px وجودة 75%) قبل الرفع، مما يقلص حجمها من 10MB إلى أقل من 1.5MB لتوفير استهلاك باقة الإنترنت ومنع تجاوز قيود الخادم.
*   **منع استنزاف ذاكرة الموبايل (Bounded Directory Queries):** استعلامات الدليل العام تعتمد حداً أقصى 20 سجلاً لكل دفعة (`LIMIT 20`) مع زر "تحميل المزيد"، وترتيب ثابت تنازلي (`ORDER BY created_at DESC`) لمنع وميض الواجهة وحماية متصفح الهاتف من الانهيار.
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
40. **`client-app/package.json`** (`Create`): إعداد حزم Next.js 16.4.6, React 19, TypeScript, Tailwind CSS v4, `@supabase/supabase-js`, `lucide-react` متوافقة تماماً مع `admin-app`.
41. **`client-app/next.config.ts`** (`Create`): إعداد `remotePatterns` لدومين Supabase لمخزن `avatars` العام ودعم صور الـ WebP/AVIF.
42. **`client-app/src/app/globals.css`** (`Create`): متغيرات الألوان الدلالية من `DESIGN.md` (Light & Dark tokens) وربط خط Cairo العربي واتجاه RTL.
43. **`client-app/src/lib/constants.ts`** (`Create`): ثوابت التطبيق المركزية (`APP_NAME`, `ITEMS_PER_PAGE = 20`, `getAdminContact()`, `getTechnicianPortalUrl()`).
44. **`client-app/src/lib/utils.ts`** (`Create`): دوال التنسيق المساعدة وتطهير أرقام الهواتف (`formatTelUrl`, `formatEgyptianWhatsAppUrl`, `formatPhoneNumber`, `getCategoryColor`).
45. **`client-app/src/lib/storage.ts`** (`Create`): دالة `buildAvatarUrl` لبناء الروابط العامة لصور البروفايل من مخزن `avatars`.
46. **`client-app/src/lib/supabase/server.ts`** (`Create`): عميل السيرفر المباشر `createPublicServerClient()` للقراءة الحصرية من View `public_technicians` بدون جلسات (`persistSession: false`, `autoRefreshToken: false`).
47. **`client-app/src/components/ui/`** (`Create`): المكونات الأساسية المشتركة بنمط Radix و Semantic Tokens: `Button`, `Badge`, `Card`, `Skeleton`, `Input`, `Select`, `Avatar`, `Separator`.
48. **`client-app/src/components/layout/`** (`Create`): مكونات التخطيط العام:
    - `Header.tsx`: شريط علوي بارتفاع 64px مع زر تحويل «انضم كصنايعي» لبوابة الصنايعية (بورت 3002) وزر البحث التفاعلي.
    - `Footer.tsx`: تذييل الصفحة بروابط الصفحات التعريفية وحقوق المبادرة.
    - `MobileBottomNav.tsx`: شريط تنقل سفلي ثابت على شاشات الموبايل (الرئيسية، البحث، التصنيفات، انضم).
    - `FloatingWhatsAppButton.tsx` و `ScrollToTopButton.tsx` و `ThemeToggle.tsx`.
49. **`client-app/src/features/home/`** (`Create`):
    - `queries.ts`: دوال جلب إحصائيات الصفحة الرئيسية، التصنيفات المميزة، والصنايعية المميزين حديثاً.
    - `components/`: `HomeHero.tsx`, `HomeCategoriesSidebar.tsx`, `HomeTechniciansSection.tsx`.
50. **`client-app/src/features/categories/`** (`Create`):
    - `queries.ts`: استعلامات جلب جميع التصنيفات مع عدد الصنايعية الفعليين لكل تصنيف، واستعلام فنيي التصنيف المحدد.
    - `components/`: `CategoryCard.tsx`, `AllCategoriesGrid.tsx`, `CategoryHeader.tsx`, `CategoryTechniciansView.tsx`.
51. **`client-app/src/features/technicians/`** (`Create`):
    - `types.ts`: عقد واجهة `PublicTechnician` الكامل وخيارات التصفية والترتيب.
    - `queries.ts`: جلب تفاصيل الصنايعي بالـ id، جلب الصنايعية المشابهين، واستعلامات التصفح بدفعات 20 سجلاً (`LIMIT 20` مع `searchParams: ?page=...`).
    - `components/`: `TechnicianCard.tsx` (مع أزرار الاتصال المباشر والواتساب)، `TechnicianProfileView.tsx`، `StickyProfileBar.tsx` (شريط اتصال سفلي سريع على الموبايل في صفحة البروفايل)، `CompactRelatedTechnicians.tsx`، `TechnicianSidebar.tsx`، `ImageViewer.tsx`، `ShareButtons.tsx`.
52. **`client-app/src/features/search/`** (`Create`):
    - `types.ts` ومحرك البحث الداخلي `search-engine.ts`.
    - `components/`: `SearchHeader.tsx`, `SearchFilters.tsx`, `SearchResults.tsx`, `SearchModal.tsx`, `SearchSidebar.tsx`.
53. **`client-app/src/app/` (Thin Pages):**
    - `layout.tsx`: غلاف التطبيق مع الخطوط والاتجاه والهيدر والفوتر والـ BottomNav.
    - `page.tsx`: الصفحة الرئيسية (Hero + أقسام المهن والفنيين).
    - `search/page.tsx`: صفحة البحث الشامل التفاعلية مع دعم الفلاتر والـ URL State ومغلف `<Suspense>`.
    - `categories/page.tsx` و `categories/[slug]/page.tsx`: دليل المهن ودليل فنيي المهنة.
    - `technicians/[id]/page.tsx`: صفحة البروفايل الكاملة للصنايعي.
    - `about/page.tsx`, `terms/page.tsx`, `privacy/page.tsx`: صفحات التعريف والشروط والخصوصية.

---

#### المجموعة 6: مصادقة وتسجيل وتوثيق الصنايعي (technician-app: Phase 6)
55. **`technician-app/package.json`** (`Create`): إعداد حزم Next.js 15, React 19, TypeScript, Tailwind CSS v4, `@supabase/ssr`, `lucide-react`.
56. **`technician-app/next.config.ts`** (`Create`): إعداد `bodySizeLimit: '6mb'` للـ Server Actions وإعداد `remotePatterns` لصور Supabase.
57. **`technician-app/src/app/globals.css`** (`Create`): متغيرات الألوان الدلالية من `DESIGN.md`.
58. **`technician-app/src/app/layout.tsx`** (`Create`): `lang="ar" dir="rtl"`، خط Cairo، وشريط علوي هيدر ثابت (64px) ورابط العودة للدليل العام.
59. **`technician-app/src/proxy.ts`** (`Create`): تحديث الجلسة وحماية `/dashboard` و `/onboarding` من دخول الزوار غير المسجلين عبر `supabase.auth.getUser()`.
60. **`technician-app/src/lib/supabase/client.ts`** و **`server.ts`** (`Create`): عملاء Supabase مع إدارة الـ Cookies.
61. **`technician-app/src/lib/storage.ts`** (`Create`): دالة `buildAvatarUrl` للصور ودوال رفع الملفات المؤقتة الخاصة.
62. **`technician-app/src/lib/phone.ts`** (`Create`): دالة `sanitizePhoneNumber` ودالة `buildWhatsAppLink`.
63. **`technician-app/src/lib/image.ts`** (`Create`): دالة ضغط الصور عبر المتصفح باستخدام Canvas لتصبح أقل من 400KB.
64. **`technician-app/src/features/auth/actions.ts`** (`Create`): `signInWithGoogle`، `signInWithEmail`، `signUpWithEmail`، و `signOut`.
65. **`technician-app/src/features/auth/components/LoginForm.tsx`** (`Create`): واجهة تسجيل الدخول بزر جوجل البارز وتبويب البريد وكلمة المرور.
66. **`technician-app/src/app/login/page.tsx`** (`Create`): صفحة دخول الصنايعية.
67. **`technician-app/src/app/auth/callback/route.ts`** (`Create`): مسار استقبال رد Google OAuth والتوجيه إلى `/dashboard` أو `/onboarding`.
68. **`technician-app/src/features/onboarding/queries.ts`** (`Create`): جلب المهن والمناطق النشطة فقط لملء قوائم الاختيار.
69. **`technician-app/src/features/onboarding/components/ImageUploader.tsx`** (`Create`): صندوق تصوير ورفع البطاقة بكاميرا الموبايل وضغطها التلقائي.
70. **`technician-app/src/features/onboarding/actions.ts`** (`Create`): رفع صورة البطاقة باسم `{user_id}/id_{timestamp}.jpg` وإدراج سجل الصنايعي.
71. **`technician-app/src/features/onboarding/components/OnboardingForm.tsx`** (`Create`): نموذج استكمال البيانات وتصوير البطاقة.
72. **`technician-app/src/app/onboarding/page.tsx`** (`Create`): صفحة إكمال البيانات للصنايعي الجديد.

---

#### المجموعة 7: لوحة تحكم الصنايعي وتجديد الاشتراك (technician-app: Phase 7)
73. **`technician-app/src/features/dashboard/queries.ts`** (`Create`): دوال `fetchMyTechnicianProfile()` و `fetchMySubscriptionRequests()`.
74. **`technician-app/src/features/dashboard/actions.ts`** (`Create`): 
    - `updateProfileDetails`: تعديل الهاتف والواتساب والمنطقة والنبذة والصورة الشخصية.
    - `resubmitRejectedIdCard`: إعادة رفع صورة بطاقة جديدة بمسار زمني فريد لتصفير حالة الرفض بالـ Trigger.
    - `submitRenewalReceipt`: رفع صورة إشعار التحويل وتسجيل طلب التجديد.
75. **`technician-app/src/features/dashboard/components/StatusCard.tsx`** (`Create`): بطاقة حالة الحساب (قيد المراجعة / مرفوض مع زر إعادة الرفع / نشط مع عداد الأيام / منتهي الاشتراك).
76. **`technician-app/src/features/dashboard/components/RenewalSection.tsx`** (`Create`): كارت بيانات التحويل (فودافون كاش وإنستاباي) وزر واتساب الإدارة ونموذج رفع الإيصال وجدول الطلبات السابقة.
77. **`technician-app/src/features/dashboard/components/EditProfileForm.tsx`** (`Create`): نموذج تعديل البيانات المسموح بها للصنايعي.
78. **`technician-app/src/app/(dashboard)/dashboard/page.tsx`** (`Create`): صفحة رقيقة تجمع مكونات لوحة الصنايعي.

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
*   **المرحلة 0 (DB):** التحقق من ظهور الجداول الخمسة، الـ View `public_technicians`، الـ RPCs، والـ Buckets الثلاثة في Supabase.
*   **المرحلة 1-4 (Admin App):** اختبار تسجيل دخول الأدمن، حماية `/(admin)/*` بـ `is_admin()`, إدارة المهن والمناطق، مراجعة البطاقات بـ Signed URLs، اعتماد وتفعيل الـ 30 يوماً التجريبية، واعتماد ورفض الإيصالات.
*   **المرحلة 5 (Client App):**
    - **المسار السعيد (Happy Path):** فتح المتصفح بدون تسجيل دخول (Incognito)، تصفح كروت الصنايعية المعتمدين والمشتركين فقط من View `public_technicians`، تجربة الفلترة بالمهنة والمنطقة والتصفح بدفعات 20 سجلاً، تجربة محرك البحث الشامل (`/search`)، واختبار نقر زر "اتصال" (`tel:`) وزر "واتساب" برابط دولي سليم (`https://wa.me/201...`)، واختبار نقر زر "انضم كصنايعي" للتحويل لبوابة الصنايعية (بورت 3002).
    - **حالات الحافة والتحقق البرمجي (Edge Cases & Invariants):**
      1. اختبار حالة الفراغ (Empty State): إدخال تصفية لمهنة أو منطقة لا تضم فنيين والتأكد من ظهور رسالة توجيهية عربية وزر لإلغاء الفلتر.
      2. اختبار تطهير أرقام الهواتف: التحقق بوحدات الاختبار من تحويل الأرقام المشرقية (`٠-٩` -> `0-9`) وحذف الصفر البادئ وبناء رابط واتساب دولي صحيح.
      3. اختبار الصورة والنبذة الفارغة (Null/Fallback): التأكد من عرض أيقونة الفني التلقائية عند غياب `avatar_url` ونص افتراضي للنبذة بدون كسر تخطيط الكارت.
      4. حدود الأخطاء (Error Boundary): التأكد من عرض صفحة `not-found.tsx` عند طلب فني غير موجود بالمعرف `[id]`، وصفحة الخطأ اللطيف `error.tsx` عند انقطاع الاتصال.
*   **المرحلة 6 (Technician Auth & Onboarding):** تسجيل حساب صنايعي عبر جوجل أو البريد، ملء نموذج التسجيل وتصوير البطاقة، والتأكد من ضغط الصورة ورفعها بالمسار الزمني وتحويله لـ `/dashboard`.
*   **المرحلة 7 (Technician Dashboard):** التحقق من عداد الأيام، تجربة زر واتساب الإدارة، وتجربة رفع الإيصال والتأكد من حجب النموذج بـ pending، وتجربة تعديل بيانات الهاتف والنبذة.

--------------------------------------------------------------------------------

*Drafted with EGM*
