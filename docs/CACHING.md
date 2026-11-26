# دستور التخزين المؤقت والشبكة — Caching & Network Constitution

> هذا المستند هو المرجع المعتمد لإدارة الكاش وإعادة التحقق اللحظي (On-Demand Revalidation) لشبكة وبوابة دليل الصنايعية (`daleel-al-sanay3ya`).
> يهدف هذا التصميم إلى تحقيق أعلى سرعة استجابة ممكنة لمستخدمي الدليل العام (`client-app`) بتكلفة استعلامات تقارب الصفر، مع ضمان التحديث اللحظي للبيانات عند قيام الإدارة (`admin-app`) أو بوابة الصنايعية (`technician-app`) بأي تغيير يؤثر على الدليل العام.

---

## 1. نموذج الكاش والتخزين (Caching Model)

1. **نموذج الإبطال الموجه بالأحداث (On-Demand Revalidation):**
   - يعتمد الدليل العام بالكامل على التخزين المسبق للنتائج باستخدام `unstable_cache` من Next.js.
   - النموذج الأساسي للتحديث هو **On-Demand Revalidation** عبر وسوم الكاش (Cache Tags).
   - عند إجراء أي تعديل مؤثر في لوحة الإدارة (`admin-app`) أو عند تعديل الصنايعي المعتمد لبياناته المسموح بها من بوابة الصنايعية (`technician-app`)، يُرسل Webhook فوري وخفيف إلى المسار الداخلي `/api/revalidate` في `client-app` مع الوسوم المستهدفة بدقة.

2. **مدة البقاء الاحتياطية الطويلة (TTL Fallback):**
   - مدة الـ TTL الافتراضية لكل الاستعلامات المخزنة هي **24 ساعة** (`revalidate: 86400`).
   - لا يتم الاعتماد على انتهاء الوقت لتحديث المحتوى؛ فالـ TTL مجرد صمام أمان تلقائي في حال حدوث عطل شبكي مؤقت بين التطبيقات، أو عند انتهاء الاشتراك سلبياً بالوقت (Passive Expiry) بحد أقصى ≤ 24 ساعة.

3. **حظر كامل لـ `cookies()` و `headers()` في صفحات واستعلامات الدليل العام والتتبع (Stateless):**
   - مسارات التصفح العامة في `client-app` (`/`, `/categories/**`, `/technicians/[id]`, `/search`, `/favorites`, `/about`, `/terms`, `/privacy`) و `layout.tsx` ومسار تتبع التفاعل (`POST /api/track`) مخصصة للزوار بدون تسجيل دخول أو كوكيز.
   - يُحظر استدعاء `cookies()` أو `headers()` داخل `layout.tsx` أو صفحات واستعلامات الدليل العام (`queries.ts` العامة) أو `POST /api/track` (يستخدم `createPublicClient()` ويتحقق من نفس الأصل عبر `Origin` / `Referer` بدون جلسات)، ويُقصر استخدام `cookies()`/`headers()` و `src/proxy.ts` ذات النطاق المحصور على جزيرة حساب العميل المعزولة (`/account`, `/complete-profile`, `/reset-password`, `/login`, `/forgot-password`, `/auth/*`) و `actions` المصادقة والتقييمات، وكذلك تجنّب تخزين نصوص البحث الحرة `?q=` داخل `unstable_cache`.
   - يضمن ذلك بقاء صفحات الدليل العام مخبأة بالكامل (Static / ISR) دون أن يتحول أي مسار عام إلى Dynamic Rendering.

4. **الحظر الصارم والشامل لجلب كل الأعمدة (`SELECT *` Prohibition) ومنع تسمم الكاش:**
   - يُمنع منعاً باتاً كتابة `select('*')` في كافة استعلامات وميزات التطبيقات؛ يجب تحديد الأعمدة المطلوبة صراحةً.
   - داخل دوال `cachedQuery`، يجب رمي الخطأ (`if (error) throw new Error(...)`) عند فشل Supabase وعدم إرجاع مصفوفات فارغة أو `null` أو أصفار من داخل الكاش حتى لا تتسمم ذاكرة الكاش لمدة 24 ساعة بأخطاء مؤقتة.

---

## 2. مصفوفة وسوم الكاش الرسمية (Cache Tags Matrix)

| وسم الكاش (Cache Tag) | نطاق البيانات المشمولة | متى يتم إبطاله (Triggers) |
|---|---|---|
| `taxonomy:categories` | قائمة جميع المهن النشطة، الأيقونات، عدد الحرفيين، وقوائم التصفح الرئيسية. | إضافة مهنة جديدة، تعديل بياناتها، تغيير ترتيبها، أو تبديل حالة تفعيلها؛ أو أي إجراء يغيّر **الظهور العام أو عدد الصنايعية في المهنة** (اعتماد صنايعي `approve_technician`، إيقاف/تفعيل `is_active`، تجديد اشتراك منتهٍ، إضافة صنايعي إدارياً، أو حذف سجل غير مُطالب `user_id IS NULL` كان ظاهراً للعامة `was_publicly_visible = true`). **ممنوع** إبطاله عند تبديل `is_verified` أو تعديل بيانات صنايعي معتمد لا يغير العدادات. |
| `taxonomy:areas` | قائمة جميع المناطق النشطة، خيارات الفلترة بالمحافظة والحي. | إضافة منطقة جديدة، تعديل بياناتها، ترتيبها، أو تفعيلها/تعطيلها فقط. (**محظور** إبطال `taxonomy:areas` عند أي عملية تخص صنايعياً واحداً). |
| `home:featured` | بيانات الصفحة الرئيسية، الصنايعية المميزين/المعتمدين، الإحصائيات التجميعية، وبيانات البحث الفوري في النافذة المنبثقة (`SearchModal` عبر `fetchSearchModalData`). | اعتماد صنايعي جديد، إيقاف/تفعيل حساب، تجديد اشتراك، إضافة صنايعي إداري، حذف سجل غير مُطالب، تبديل `is_verified`، تعديل التقييمات، أو تعديل الصنايعي الظاهر لبياناته في `technician-app`. |
| `category:<slug>` | قائمة الصنايعية التابعين لمهنة محددة، والمناطق المتاحة ضمن هذه المهنة (يدعم الحروف العربية والإنجليزية). | اعتماد، تعديل (من الإدارة أو `technician-app`)، إيقاف، تبديل `is_verified`، حذف سجل غير مُطالب، تعديل تقييم، أو تمديد اشتراك صنايعي ضمن هذه المهنة، أو تعديل الـ `slug` للمهنة نفسها. |
| `technician:<id>` | بيانات الملف الشخصي الكامل لصنايعي محدد (الاسم، النبذة، التقييم، الواتساب، الهاتف، المنطقة، الصورة، وشارة `is_verified`). | اعتماد الحساب، رفضه، إيقافه/تنشيطه، تبديل `is_verified`، تمديد الاشتراك، تعديل تقييم، أو تعديل البيانات الشخصية للصنايعي من الإدارة أو `technician-app`. |

---

## 3. محرك الاستعلام الموحد (`cachedQuery`)

يتم تغليف دوال الاستعلام العامة في `client-app` عبر المغلف المركزي `cachedQuery` المتواجد في `@/lib/cache` بالاشتراك مع العميل العام عديم الحالة `createPublicClient`:

```typescript
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";
import { createPublicClient } from "@/lib/supabase/public";

export const getFeaturedTechnicians = cachedQuery(
  async () => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("public_technicians")
      .select("id, full_name, phone, whatsapp, avatar_url, category_name, category_slug, area_name")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(6);
    if (error) throw new Error(error.message);
    return data || [];
  },
  ["home", "featured-technicians"],
  {
    tags: [CACHE_TAGS.homeFeatured],
    revalidate: 86400,
  }
);
```

---

## 4. مسار إعادة التحقق الداخلي والمحمي (`/api/revalidate`)

يحتوي مسار `/api/revalidate` في `client-app` على تدابير أمنية وتحققية صارمة تضمن حماية السيرفر والذاكرة من أي إساءة استخدام:

1. **مبدأ الإغلاق عند الفشل (Fail-Closed) وحظر كلمات السر الافتراضية:**
   - يفحص المسار وجود متغير البيئة `process.env.REVALIDATION_SECRET`.
   - إذا لم يكن المتغير معيناً في السيرفر، يُرفض الطلب فوراً برمز `500 Server misconfiguration` مع تسجيل تحذير إداري، مع حظر تام لأي Fallback Secret افتراضي في الكود.

2. **المقارنة الآمنة زمنياً ومنع هجمات التوقيت (Timing-Attack Protection):**
   - يُقارن مفتاح الهيدر `x-revalidate-secret` بالقيمة المتوقعة باستخدام `crypto.timingSafeEqual` بعد مطابقة طول الـ Buffers:
     ```typescript
     const secretBuffer = Buffer.from(secret);
     const expectedBuffer = Buffer.from(expectedSecret);
     if (
       secretBuffer.length !== expectedBuffer.length ||
       !crypto.timingSafeEqual(secretBuffer, expectedBuffer)
     ) {
       return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
     }
     ```

3. **سقف صارم لمصفوفة الوسوم (Rate & Memory Limit):**
   - يشترط المسار أن تكون `tags` مصفوفة غير فارغة وبحد أقصى **30 وسماً** في الطلب الواحد (`tags.length <= 30`).
   - في حال تجاوز السقف يُرفض الطلب فوراً برمز `400 Bad Request` لحماية موارد السيرفر.

4. **التحقق من القائمة البيضاء ودعم الـ Slugs العربية (Whitelist & UTF-8 Sanitization):**
   - تُمرر الوسوم بدالة `normalizeAndValidateTag` التي تقوم بفك تشفير الوسم عبر `decodeURIComponent` لمعالجة الـ Slugs العربية المحولة في روابط الـ Webhook.
   - تُقبل حصراً الوسوم الثابتة المعتمدة (`taxonomy:categories`, `taxonomy:areas`, `home:featured`) أو الوسوم الحبيبية المطابقة للتعبيرات النمطية الصارمة:
     - `category:<slug>`: حروف Unicode وأرقام وشرطات (`/^[\\p{L}\\p{N}_-]+$/u`).
     - `technician:<id>`: معرّف أو UUID سليم (`/^[a-zA-Z0-9_\\-]+$/`).
   - يتم إهمال أو رفض أي وسم يخالف القائمة البيضاء وإرجاعه في حقل `rejected` ضمن الاستجابة.

---

## 5. التنفيذ غير المانع في الإدارة وبوابة الصنايعية (`revalidateClientTags`)

تُدار عمليات إبطال الكاش من لوحة الإدارة (`admin-app/src/lib/revalidate-client.ts`) وبوابة الصنايعية (`technician-app/src/lib/revalidate-client.ts`) عبر الدالة المركزية `revalidateClientTags` باستخدام متغيري البيئة `CLIENT_APP_URL` و `REVALIDATION_SECRET` وفق الضوابط التالية:

1. **تنفيذ غير مانع (Non-blocking):**
   - استدعاء المسار يتم بهدوء دون تعطيل أو إيقاف تنفيذ الـ Server Actions للإدارة أو الصنايعي.
   - فشل الاتصال الشبكي أو تأخر استجابة تطبيق العميل لا يؤدي بأي حال إلى التراجع عن أي عملية كتابة في قاعدة البيانات (No Rollback).

2. **مهلة زمنية قصيرة وحماية الاستجابة (Timeout 3s):**
   - استخدام `AbortSignal.timeout(3000)` لقطع الطلب في حال تأخر العميل، لمنع تراكم الطلبات المعلقة في السيرفر.

3. **قواعد حزم الإبطال الحبيبية (Granular Tag Rules):**
   - **منع إبطال `taxonomy:areas`:** لا يجوز مطلقاً إرسال `taxonomy:areas` عند أي تعديل يخص صنايعياً واحداً.
   - **تقييد `taxonomy:categories`:** يُرسل `taxonomy:categories` **فقط** عند الإجراءات التي تغيّر ظهور الصنايعي أو عدد الصنايعية الظاهرين في المهن (`approveTechnicianAction`, `rejectTechnicianAction`, `toggleTechnicianStatusAction`, `extendSubscriptionAction`, `approveSubscriptionRequestAction`, أو `deleteUnclaimedTechnicianAction` عندما يكون `wasPubliclyVisible = true`).
   - **تبديل `is_verified` وتعديل بيانات الصنايعي من `technician-app`:** يمرّر `{ includeCategoriesTaxonomy: false }` (أو حزمة `[home:featured, technician:<id>, category:<slug>]` فقط) لأن عدد الفنيين الظاهرين لم يتغير:
     ```typescript
     // مثال: تبديل is_verified في admin-app أو تعديل بيانات فني ظاهر في technician-app
     await revalidateClientTags([
       "home:featured",
       `technician:${technicianId}`,
       `category:${categorySlug}`,
     ]);
     ```
   - **تحديث بيانات البحث الفوري (`SearchModal`):** تُوسم دالة `fetchSearchModalData` في `client-app` بـ `CACHE_TAGS.homeFeatured` (بالإضافة إلى `taxonomy:categories` و `taxonomy:areas`) وتجلب `is_verified` الحقيقي بدلاً من أي قيمة ثابتة، مما يضمن تحديث نتائج النافذة المنبثقة فور تعديل بيانات الفني أو تبديل `is_verified`.

---

## 6. دليل المطور لإضافة ميزة أو استعلام جديد (Developer Guide for New Features)

عند إضافة أي ميزة قراءة جديدة في `client-app` أو إجراء كتابة مرتبط بها في `admin-app`، يجب على المطور أو الـ Sub-agent اتباع الخطوات الأربع الإلزامية التالية بالترتيب:

### الخطوة الأولى: تسجيل وسوم الكاش في `src/lib/cache/tags.ts`
تحقق مما إذا كانت البيانات تتبع وسماً موجوداً بالفعل، وإذا كانت ميزة جديدة تتطلب وسماً مستقلاً، سجّله في كائن `CACHE_TAGS`:
```typescript
export const CACHE_TAGS = {
  // ... الوسوم السابقة
  newFeature: "feature:items",
  newFeatureItem: (id: string) => `feature:${id}`,
} as const;
```
*(تأكد من إضافة النمط الجديد إلى دالة التحقق `normalizeAndValidateTag` في مسار `/api/revalidate` إذا كان الوسم ديناميكياً).*

### الخطوة الثانية: كتابة دالة الاستعلام مع حظر `SELECT *`
أنشئ دالة القراءة داخل `src/features/<feature>/queries.ts` باستخدام العميل العام `createPublicClient()` مع تحديد أسماء الأعمدة الصريحة المطلوبة للواجهة فقط:
```typescript
import { createPublicClient } from "@/lib/supabase/public";

// تحديد الحقول الصريحة فقط (ممنوع select('*') نهائياً)
const SELECT_FIELDS = "id, title, slug, created_at";

async function fetchFeatureItems() {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("feature_table")
    .select(SELECT_FIELDS)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}
```

### الخطوة الثالثة: تغليف الاستعلام بمغلف `cachedQuery`
غلّف الدالة بمغلف `cachedQuery` مع تمرير مفاتيح الكاش الفريدة `keyParts` والوسوم المناسبة وصمام الأمان الزمني 24 ساعة:
```typescript
import { cachedQuery, CACHE_TAGS } from "@/lib/cache";

export const getFeatureItems = cachedQuery(
  fetchFeatureItems,
  ["feature", "items-list"],
  {
    tags: [CACHE_TAGS.newFeature],
    revalidate: 86400, // 24 ساعة افتراضياً
  }
);
```

### الخطوة الرابعة: ربط إجراءات الكتابة في الإدارة بالإبطال اللحظي
داخل ملف `src/features/<feature>/actions.ts` في `admin-app`، استدعِ `revalidateClientTags` بعد إتمام عملية الكتابة في قاعدة البيانات لتحديث الكاش فوراً:
```typescript
import { revalidateClientTags } from "@/lib/revalidate-client";

export async function updateFeatureItemAction(id: string) {
  // 1. تنفيذ العملية في قاعدة البيانات عبر Supabase
  // ...
  
  // 2. إبطال الكاش اللحظي بشكل حبيبي غير مانع
  await revalidateClientTags([
    "feature:items",
    `feature:${id}`,
  ]);

  return { success: true };
}
```

---

## 7. سياسة الصور وشبكة التوزيع (CDN & Supabase Storage)

1. **كاش صور البروفايل (`avatars`):**
   - عند رفع أي صورة شخصية في Supabase Storage عبر السيرفر، يتم تزويدها بهيدر:
     `cacheControl: "31536000"` (سنة كاملة، كاش غير قابل للتغيير Immutable على الـ CDN والعميل).
   - لتحديث الصورة، يتم توليد مسار فريد وجديد للملف (UUID جديد)، مما يجعل الرابط جديداً بالكامل ويتفادى مشكلة الكاش القديم.

2. **تحسين أداء الصور في Next.js (`client-app`):**
   - ضبط `images: { unoptimized: true }` في `next.config.ts`.
   - الاعتماد المباشر على شبكة توزيع Supabase CDN العالمية دون استهلاك موارد المعالج أو ذاكرة خادم Next.js في تحويل صيغ الصور، مع تعيين `remotePatterns` لدومينات Supabase بدقة.
