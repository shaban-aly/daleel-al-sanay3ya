# Project Rules — دليل الصنايعية (Elephant Memory)

## 1. المراجع الثابتة (المصدر الوحيد للحقيقة)
قبل التخطيط أو كتابة أي كود، اقرأ هذه الملفات والتزم بها حرفياً ولا تعدّلها دون موافقة صريحة من المستخدم:
- `docs/SPEC.md` : النطاق، رحلات المستخدمين، والميزات الممنوعة (Out of Scope).
- `docs/SCHEMA.sql` : أسماء الجداول، الـ View (`public_technicians`)، دوال الـ RPC، ومخازن الصور.
- `docs/DESIGN.md` : متغيرات الألوان (`globals.css`)، ربط Tailwind v4، خط `Cairo`، وقواعد الـ RTL والموبايل.

## 2. آلية التخطيط والتنفيذ والمراجعة (Workflow)
- **التخطيط أولاً:** أنت المسؤول عن تقسيم المشروع إلى خطة مهام صغيرة ومعزولة ومرتبة منطقياً، ويجب عرض الخطة على المستخدم للمراجعة والموافقة قبل البدء في الكود.
- **ترتيب البناء المفضل:** البدء بـ `admin-app` أولاً (لتوفير المهن والمناطق ومراجعة الطلبات)، ثم بناء `client-app` شريحة تلو الأخرى.
- **العزل الصارم:** في كل دورة تنفيذ، اعمل على مهمة واحدة صغيرة فقط دون لمس ملفات خارج نطاقها. أثناء العمل على `admin-app` ممنوع لمس `client-app` والعكس صحيح.
- **المراجعة الذاتية قبل الإغلاق:** بعد كل مهمة، راجع شغلك فعلياً ضد الملفات المرجعية الثلاثة وتأكد من:
  1. نجاح فحص الأنواع والبناء بدون أخطاء (`npm run build` أو `tsc --noEmit`).
  2. عدم إضافة أي ميزة من قسم `Out of Scope`.
  3. تقديم خطوات اختبار واضحة للمستخدم ليتأكد بنفسه قبل الانتقال للمهمة التالية.

## 3. خطوط حمراء غير قابلة للتفاوض
- **الألوان والثيم:** استخدام الـ Semantic Tokens المعرّفة في `globals.css` فقط (`bg-card`, `bg-accent`, `text-on-accent`, `bg-action`, ...). ممنوع تماماً ألوان Tailwind الخام (`bg-white`, `text-gray-900`) وممنوع كتابة `dark:...` يدوياً.
- **اللغة والاتجاه:** `lang="ar" dir="rtl"` بالكامل، كل النصوص الظاهرة بالعربية البسيطة، وأرقام الهواتف والواتساب بـ `dir="ltr"`.
- **الأمان:** صفحات العميل العامة تقرأ حصرياً من `public_technicians` (ممنوع قراءة جدول `technicians` مباشرة)، وصور `id-cards` و `receipts` تُعرض فقط عبر `Signed URLs` مؤقتة.
- **سياسة الإصدارات المستقرة (Version Policy):**
  - اعتماد أحدث الإصدارات المستقرة (Latest Stable عبر `@latest`) من Next.js (App Router) و React و TypeScript و Tailwind CSS و Supabase (`@supabase/supabase-js` و `@supabase/ssr`) و `lucide-react` بدلاً من التقيّد بأي أرقام إصدارات قديمة مذكورة في المستندات.
  - ممنوع نهائياً استخدام أي إصدارات تجريبية (`canary`, `beta`, `rc`, `alpha`).
  - يجب التأكد لاحقاً أن `client-app` يستخدم نفس أرقام الإصدارات المثبتة في `admin-app`.

## 4. بنية الكود المعتمدة (Feature-Based Architecture)
المشروعان يتبعان تقسيمة `src/features/<feature>/` بالقواعد الصارمة التالية:

### قواعد فصل اللوجيك عن الواجهة (غير قابلة للتفاوض)
- **ممنوع استيراد Supabase مباشرة داخل أي مكون واجهة (`components/`):** المكونات تستقبل البيانات عبر `props` فقط، وتنفّذ العمليات باستدعاء دوال من `actions.ts` فقط.
- **`queries.ts`:** ملف القراءة من DB (Server-side فقط). يستورد `createServerClient`.
- **`actions.ts`:** ملف الكتابة والـ RPCs والتحقق (Server Actions). يستورد `createServerClient`.
- **`src/lib/storage.ts`:** المكان الوحيد لرفع الصور، توليد Signed URLs، وبناء روابط الصور العامة (`buildAvatarUrl`, `getSignedUrl`).
- **`src/app/**/page.tsx` خفيفة جداً (Thin Pages):** دورها جلب البيانات الأولية عبر `queries.ts` وتمريرها للمكون الرئيسي فقط — بدون لوجيك أو JSX طويل.
- **`src/components/ui/` صمّاء (Pure UI):** مكونات قابلة لإعادة الاستخدام لا ترتبط بأي جدول أو ميزة محددة.
- **`src/proxy.ts` داخل `src/` (معيار Next.js 16+):** في المشروعين، يتم استخدام `src/proxy.ts` وتصدير دالة `proxy` بدلاً من `middleware.ts` وفقاً لمعايير Next.js 16+.

### مجلدات الميزات المعتمدة
```
admin-app/src/features/
├── auth/          ← signIn, signOut
├── overview/      ← أرقام الإحصاء
├── taxonomy/      ← إدارة المهن والمناطق
├── technicians/   ← التوثيق + إدارة الحسابات
└── subscriptions/ ← الإيصالات + التجديد

client-app/src/features/
├── auth/          ← Google + email login
├── onboarding/    ← تسجيل الصنايعي الجديد
├── dashboard/     ← لوحة الصنايعي
└── directory/     ← الدليل العام وصفحة البروفايل
```

### القرارات التقنية الثابتة
- **Redirect بعد login:** Middleware خفيف (session refresh + حماية `/dashboard` و `/onboarding` فقط). فحص وجود سجل `technicians` يتم في `/auth/callback/route.ts` وفي Server Components.
- **`avatar_url` في DB:** يُخزَّن كـ path نسبي (`{user_id}/avatar.jpg`). بناء الرابط العام يتم حصرياً في `src/lib/storage.ts` عبر `buildAvatarUrl()`. `next.config.ts` يحتوي `images.remotePatterns` لدومين Supabase في المشروعين.
- **رقم هاتف وواتساب الإدارة:** يُعرّف مركزياً داخل الكود في `src/lib/constants.ts` (بصيغة دولية بدون `+` مثل `2010xxxxxxxx`) عبر دالة مساعدة (مثل `getAdminContact()`) لسهولة تحويل مصدره لاحقاً ليُجلب من قاعدة البيانات عند الحاجة.
- **منع تكرار طلبات الإيصال:** `UNIQUE INDEX` جزئي في DB (`idx_one_pending_per_technician`) + إخفاء فورم الرفع في UI مع رسالة واضحة.

## 5. قواعد Git — Monorepo (غير قابلة للتفاوض)
- **Git واحد فقط في الجذر:** المشروع Monorepo بمستودع Git واحد في `daleel-al-sanay3ya/`. ممنوع وجود أي مجلد `.git` داخل `admin-app/` أو `client-app/`. عند إنشاء تطبيق Next.js جديد استخدم الخيار `--disable-git`، أو احذف مجلد `.git` الداخلي فوراً بعد الإنشاء قبل أي خطوة أخرى.
- **تسمية الـ Commits (إلزامية):** كل commit يبدأ بنطاق واضح:
  - `feat(admin):` — ميزة في `admin-app`
  - `feat(client):` — ميزة في `client-app`
  - `feat(db):` — تعديل في `supabase/`
  - `chore:` — إعدادات، توثيق، بنية مجلدات
  - `fix(admin):` / `fix(client):` / `fix(db):` — إصلاح خطأ
- **ممنوع نهائياً commit لملفات `.env.local`:** هذا الملف مدرج في `.gitignore` ولا يُستثنى أبداً. لا تستخدم `git add -f` على أي ملف `env`.