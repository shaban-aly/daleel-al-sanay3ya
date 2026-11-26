# concepts_brief.md — الخلاصة المعمارية الشاملة لمنظومة «دليل الصنايعية»

> **الوثيقة المرجعية السريعة للمهندسين والـ Sub-agents:** ملخص مركز للهندسة المعمارية، حدود النطاق، عقود البيانات، وحوكمة التطوير بنظام الـ 3-App Monorepo.

---

## 1. الهيكلية العامة (3-App Monorepo Architecture)

تم اعتماد معمارية **Monorepo بثلاثة تطبيقات ويب مستقلة تماماً** تشترك في مستودع Git موحد ونفس قاعدة بيانات Supabase ونظام التصميم (`globals.css` + Tailwind v4):

```
daleel-al-sanay3ya/
├── admin-app/         # لوحة تحكم الإدارة المركزية (بورت 3001)
├── client-app/        # تطبيق الدليل العام للعملاء الزوار (بورت 3000)
├── technician-app/    # بوابة وتطبيق الصنايعية المستقل (بورت 3002)
├── docs/              # وثائق المشروع (SPEC.md, DESIGN.md, SCHEMA.sql, CACHING.md)
└── supabase/          # المايجريشنز (001–014)، السياسات، ومخطط قاعدة البيانات
```

---

## 2. مصفوفة التطبيقات والمسؤوليات (Applications Matrix)

| التطبيق | البورت | الفئة المستهدفة | طبيعة المصادقة (Auth) | الميزات المعتمدة (`src/features/`) | مصدر قراءة البيانات والعمليات |
|---|---|---|---|---|---|
| **`admin-app`** | `3001` | فريق إدارة المنصة | بريد إلكتروني + كلمة مرور، مع فحص صارم عبر `rpc('is_admin')` (`sb-admin-auth`) | `auth` · `overview` · `taxonomy` · `technicians` · `subscriptions` · `messages` · `reviews` · `users` | استعلامات كاملة بصلاحية الأدمن، دوال RPCs ذرية، Signed URLs للمستندات الحساسة، إبطال كاش `client-app` |
| **`client-app`** | `3000` | العملاء الزوار والمسجلون (موبايل / ديسكتوب) | تصفح واتصال **بدون إجبار على تسجيل الدخول** + دخول اختياري للعملاء (بريد أو Google عبر `sb-client-auth`) للتقييم وإدارة الحساب | `home` · `categories` · `technicians` · `search` · `favorites` · `about` · `legal` · `client-auth` · `reviews` | قراءة حصرية من `public_technicians` و `public_technician_reviews` عبر `createPublicClient()` + `cachedQuery` ISR، وتتبع `POST /api/track` + `GA4` |
| **`technician-app`** | `3002` | الصنايعية والحرفيون | Google Sign-In أو بريد إلكتروني وكلمة مرور (`sb-tech-auth` + تأكيد البريد) | `auth` · `onboarding` · `dashboard` | جداول `technicians`، `subscription_plans`، `subscription_requests`، `technician_daily_stats`، و `public_technician_reviews` وفق RLS، رفع صور مضغوطة `< 400KB`، وإبطال كاش `client-app` |

---

## 3. تفصيل أدوار التطبيقات الثلاثة

### أ) تطبيق الدليل العام للعملاء (`client-app` — بورت `3000`)
- **الهدف الجوهري:** وصول سريع وخالٍ من أي احتكاك للعميل للبحث عن فني موثوق والتواصل معه بلمستين دون إجباره على إنشاء حساب، مع مصادقة اختيارية للتقييمات.
- **الخصائص المعمارية:**
  - التصفح، البحث (`/search`)، الفئات (`/categories/[slug]`)، المفضلة (`/favorites`)، والاتصال/الواتساب، ونموذج التواصل متاحة للزوار دون أي تسجيل دخول أو كوكيز (`createPublicClient()` + `cachedQuery` ISR).
  - جزيرة مصادقة اختيارية معزولة (`client-auth` & `reviews`) عبر `/login`، `/forgot-password`، `/reset-password`، `/complete-profile`، `/account` محمية بـ `src/proxy.ts` ذات نطاق محصور (`sb-client-auth`) لإضافة وتعديل التقييمات.
  - قراءة الدليل تتم حصرياً من View `public_technicians` بسياق `SECURITY DEFINER` (بـ 18 عموداً تشمل `is_verified`)، مما يحجب `id_card_path` وحسابات الصنايعية غير المفعلين أو غير مسددي الاشتراك.
  - فصل شارة الثقة: تمييز القبول العام في الدليل (`verification_status = 'approved'` ← «حساب معتمد») عن شارة التوثيق اليدوي (`is_verified = true` ← شارة «موثق»)، مع فلتر «موثق فقط» (`?verified=1`) وترتيب أسبقية للموثقين عند تساوي التقييمات.
  - تقسيم الصفحات (`Pagination`) بـ 12 سجلاً في الصفحة (`ITEMS_PER_PAGE = 12`) مع ترتيب حتمي ثابت عبر SQL و JS.
  - أزرار اتصال مباشر (`tel:01xxxxxxxxx`) ورسائل واتساب فورية بروابط دولية مطهرة (`https://wa.me/201xxxxxxxxx`)، مغلفة بمكون تتبع يرسل أحداث التفاعل إلى `POST /api/track` (بـ `sendBeacon` / `keepalive` ومنع تكرار لكل يوم بتوقيت القاهرة) مع `GA4` اختياري.
  - زر في الهيدر («انضم كصنايعي») يوجه الزائر إلى بوابة الصنايعية المستقلة (`technician-app` على بورت 3002).

### ب) بوابة الصنايعية المستقلة (`technician-app` — بورت `3002`)
- **الهدف الجوهري:** تمكين الصنايعي من تسجيل حسابه، استكمال بياناته المهنية، رفع وثيقة إثبات الهوية، متابعة ظهوره وإحصائياته، وتجديد اشتراكه عبر الباقات المتاحة.
- **الخصائص المعمارية:**
  - مصادقة معزولة (`1 Account = 1 Role` عبر `get_my_account_role()` و `RoleConflictCard`) تدعم Google Sign-In أو البريد الإلكتروني وكلمة المرور (`/login`, `/auth/callback`, `/auth/confirm`, `/forgot-password`, `/reset-password`, `/auth/signout`) مع حماية Turnstile/hCaptcha ومهلة 60 ثانية لإعادة الإرسال.
  - نموذج استكمال البيانات وتصوير البطاقة (`/onboarding`): تنبيه خصوصية من 3 نقاط أعلى مكون الرفع، ويدعم التقاط وجه البطاقة فقط بكاميرا الموبايل وضغط الصورة تلقائياً في المتصفح لأقل من 400KB (مع رفض HEIC وفحص Magic Bytes).
  - لوحة تحكم الصنايعي (`/dashboard`):
    - **بطاقة الظهور ذات الـ 5 شروط:** تفحص شروط `public_technicians` الخمسة بالترتيب (`verification_status`، `is_active`، `subscription_ends_at`، تفعيل المهنة، تفعيل المنطقة) + حالة شارة `is_verified` + إعادة رفع البطاقة المرفوضة بمسار زمني فريد `{userId}/id-card-{timestamp}.jpg` وحذف الملف المرفوض السابق.
    - زر «مشاركة صفحتي» (يُفعَّل فقط عند ظهور الحساب في الدليل العام) + رابط «معاينة صفحتي» (`?src=tech_preview` المستثنى من التتبع) + زر تذكير تقويم `.ics` اختياري قبل انتهاء الاشتراك بـ 3 أيام.
    - **ملخص التفاعل (30 يوماً وكل الوقت):** يقرأ من `technician_daily_stats`؛ وإذا كان مجموع المشاهدات والنقرات خلال 30 يوماً `< 5` تُخفى الأرقام وتُعرض نصائح تحسين الملف والمشاركة لتفادي إحباط الحسابات الجديدة.
    - **التقييمات للقراءة فقط:** عرض تقييمات العملاء من `public_technician_reviews` مع زر «الإبلاغ عن تقييم» الذي يفتح رسالة واتساب جاهزة لإدارة المنصة (بينما جدول `review_reports` مؤجل للمرحلة الثانية).
    - **تجديد الاشتراك عبر 4 باقات (`1m / 3m / 6m / 1y`):** عرض الباقات النشطة من `subscription_plans` (`500 / 1,350 / 2,400 / 4,200` جنيه)، بيانات المحافظ (`NEXT_PUBLIC_VODAFONE_CASH_NUMBER` و `NEXT_PUBLIC_INSTAPAY_HANDLE`)، زر واتساب، ونموذج رفع الإيصال المحمي بـ `idx_one_pending_per_technician`.
    - تعديل البيانات المسموح بها (`phone`, `whatsapp`, `bio`, `avatar_url`, `area_id` مع قفل `full_name` و `category_id` و `id_card_path` بعد القبول)، مع إبطال كاش `client-app` عبر `/api/revalidate` دون إبطال `taxonomy:areas` أو `taxonomy:categories`.
  - حماية المسارات الخاصة (`/dashboard` و `/onboarding`) وتحديث الجلسات عبر `src/proxy.ts` (`sb-tech-auth`) باستخدام `supabase.auth.getUser()`.

### ج) لوحة تحكم الإدارة (`admin-app` — بورت `3001`)
- **الهدف الجوهري:** إدارة التصنيفات، مراجعة بطاقات الرقم القومي، اعتماد إيصالات الدفع، متابعة التفاعل والاشتراكات القريبة من الانتهاء، الإشراف على التقييمات والعملاء، وتوثيق الحسابات المراجعة.
- **الخصائص المعمارية:**
  - دخول مقيد بالأدمن فقط مع حماية مسارات `/(admin)/*` في `src/proxy.ts` (`sb-admin-auth`) والتحقق عبر `rpc('is_admin')`، وشريط جانبي بـ 7 روابط (`/`, `/technicians`, `/subscriptions`, `/taxonomy`, `/messages`, `/reviews`, `/users`).
  - النظرة العامة (`/overview`): عرض إحصائيات التفاعل لـ 30 يوماً (`admin_get_overview_engagement`) وعدد الاشتراكات التي أوشكت على الانتهاء (`<= 5` أيام).
  - إدارة الصنايعية والتوثيق (`/technicians`):
    - تبويب خاص للاشتراكات القريبة من الانتهاء (`?tab=expiring` خلال `<= 5` أيام دون إيصال معلق) مع تنبيه حد الإرسال اليومي على واتساب (`3–5` رسائل/يوم) وزر «تم التذكير» (`admin_mark_expiry_reminded`).
    - معاينة البطاقات عبر Signed URLs واعتماد الحساب مع شهر تجريبي 30 يوماً ذرياً (`approve_technician`) أو الرفض مع السبب.
    - زر يدوي لتبديل شارة «موثق» (`admin_set_technician_verified`) دون إبطال `taxonomy:categories`، ونافذة إحصائيات تفاعل الصنايعي (`admin_list_technician_stats`).
    - تمييز الأرقام المكررة بمقارنة موحدة لصيغة `01xxxxxxxxx` (تشمل مقارنة `phone` مع `whatsapp` بعد تجريد بادئة `2`)، مع **حذف نهائي محمي (`admin_delete_unclaimed_technician`) مقيد حصراً بالسجلات المضافة إدارياً (`user_id IS NULL`)** عبر نافذة تأكيد تعرض عدد التقييمات والأيام المتبقية؛ بينما الحسابات المسجلة ذاتياً (`user_id IS NOT NULL`) تكتفي بالإيقاف (`is_active = false`).
  - إدارة الاشتراكات والإيصالات (`/subscriptions`): عرض `plan_code` و `requested_days` و `expected_amount_egp` بجانب الإيصال، واعتماد الطلب وفق أيام الباقة تلقائياً (`days = null` في `approve_subscription_request`) أو تعديلها يدوياً (`[30, 90, 180, 365]`) مع إلزامية `admin_note`.
  - إدارة المهن والمناطق (`/taxonomy`)، رسائل التواصل (`/messages`)، التقييمات (`/reviews`)، والعملاء (`/users` مع الحظر والتطهير `admin_soft_purge_client`).

---

## 4. عقود الأمان والبيانات (Security & Data Contracts)

### أ) سلامة البيانات والـ RLS
- **`technicians`:** محمي بـ RLS؛ الصنايعي يقرأ ويعدل سجله فقط، والأدمن يمتلك الصلاحية الكاملة، مع حارس `enforce_single_account_role()` وعزل `1 Account = 1 Role`.
- **`public_technicians` View:** المنفذ الحصري لـ `client-app`؛ يعمل بـ `SECURITY DEFINER` ويعرض 18 عموداً (تشمل `is_verified`) للمعتمدين النشطين ذوي الاشتراك الساري ضمن مهن ومناطق نشطة، ومجرد تماماً من `id_card_path` و `user_id` و `last_expiry_reminder_at`.
- **`public_technician_reviews` View & `technician_reviews`:** عزل تقييمات العملاء ومنع التقييم الذاتي أو تعديل التقييمات المخفية، مع إعادة احتساب `avg_rating` و `reviews_count` ذرياً.
- **`subscription_plans` & `subscription_requests`:** خطط الباقات (`1m`, `3m`, `6m`, `1y`) محفوظة في `subscription_plans`، وتنسخ `requested_days` و `expected_amount_egp` عبر `BEFORE INSERT` trigger، مع منع أكثر من طلب `pending` لنفس الصنايعي بـ `idx_one_pending_per_technician`.
- **`technician_daily_stats` & `track_technician_event`:** إحصائيات يومية مجمعة بتوقيت القاهرة مقيدة بـ `TRACKING_SECRET` مخزن في schema خاص (`private`) ولا تقبل سوى الصنايعية الظاهرين في `public_technicians`.
- **`trg_protect_technician_fields` (`protect_technician_fields()`):** تريجر بقاعدة البيانات يمنع الصنايعي من تعديل `user_id` و `subscription_ends_at` و `is_active` و `is_verified` و `last_expiry_reminder_at`، ويقفل `full_name` و `category_id` و `id_card_path` بعد القبول (`approved`)، ويعيد تصفير حالة الرفض عند إعادة الرفع بمسار زمني فريد.

### ب) مخازن الملفات (Storage Buckets)
- **`avatars` (Public Bucket — حد أقصى `500KB`):** صور البروفايل الشخصية؛ قراءة عامة، وكاش CDN سنة (`31536000`)، ورابط عام يُبنى بـ `buildAvatarUrl()`.
- **`id-cards` (Private Bucket — حد أقصى `500KB`):** صور بطاقات الهوية؛ وصول مقيد عبر Signed URLs مؤقتة للأدمن وصاحب الحساب فقط، مع سياسة `DELETE` تسمح للأدمن أو للمالك الحصري بحذف الملفات غير المرتبطة حالياً بـ `id_card_path`.
- **`receipts` (Private Bucket — حد أقصى `750KB`):** صور إيصالات التحويل؛ وصول مقيد بـ Signed URLs للأدمن وصاحب الطلب فقط، مع سياسة `DELETE` تسمح للأدمن أو للمالك الحصري بحذف الملفات غير المرتبطة بـ `subscription_requests`.

---

## 5. قواعد التطوير والتنسيق (Engineering Guardrails)

1. **عزل النطاق الصارم:** أثناء العمل على أي تطبيق من التطبيقات الثلاثة (`admin-app`, `client-app`, `technician-app`) يُحظر تماماً لمس ملفات التطبيقات الأخرى.
2. **معمارية الميزات (Feature-Based):**
   - جذر الميزة (`src/features/<feature>/`) يحتوي فقط على ملفات اللوجيك والأنواع (`queries.ts`, `actions.ts`, `types.ts`).
   - جميع مكونات الواجهة تُوضع حصراً داخل `src/features/<feature>/components/`.
   - سقف حجم أي ملف مكون هو 300 سطر، مع فصل الجداول والنماذج والمودالات منطقياً.
3. **معيار `src/proxy.ts`:** تصدير دالة `proxy` والاعتماد على `supabase.auth.getUser()` في `admin-app` و `technician-app` (ممنوع إنشاء `middleware.ts`).
4. **نظام التصميم (`docs/DESIGN.md`):**
   - استخدام الـ Semantic Tokens المعرفة في `globals.css` فقط (ممنوع ألوان Tailwind الخام وممنوع `dark:` اليدوي).
   - `lang="ar" dir="rtl"` وخط `Cairo` العربي في التطبيقات الثلاثة، مع عرض الهواتف والأرقام بـ `dir="ltr" tabular-nums`.
5. **رسائل الـ Git Commit:**
   - `feat(admin):` / `fix(admin):` — خاص بـ `admin-app`
   - `feat(client):` / `fix(client):` — خاص بـ `client-app`
   - `feat(technician):` / `fix(technician):` — خاص بـ `technician-app`
   - `feat(db):` / `fix(db):` — خاص بـ `supabase/`
   - `chore:` — توثيق، إعدادات، بنية مجلدات
