# DESIGN.md — نظام التصميم ومواصفات الواجهات (v2 & Phase 1)

## 1. المبادئ الحاكمة (Design Rules)
- **الموبايل أولاً (Mobile-First):** كل شاشة في `client-app` و `technician-app` تُبنى أولاً لشاشة موبايل (`360px`–`430px`) ثم تتمدد للشاشات الأكبر.
- **عربي بالكامل (RTL):** تفعيل `lang="ar" dir="rtl"` في `<html>` في التطبيقات الثلاثة (`admin-app`, `client-app`, `technician-app`)، بلغة مصرية/عربية بسيطة خالية من المصطلحات الإنجليزية.
- **الأيقونات:** استخدام `lucide-react` فقط بسمك موحد (`strokeWidth={2}`).
- **نظام الثيمين عبر المتغيرات فقط (Strict Token Rule):**
  - ممنوع كتابة ألوان Tailwind الخام (`bg-white`, `bg-gray-100`, `text-slate-900`, `bg-blue-600`).
  - ممنوع كتابة `dark:...` يدوياً في المكونات.
  - الاستثناء الوحيد المعتمد هو `bg-black/60` و `bg-black/75` لطبقات التعتيم الخلفية (Backdrop Overlays) في الـ Modals و الـ Drawers والـ Lightbox فقط.
  - الالتزام التام بالكلاسات الدلالية المعرّفة في `@theme inline` أدناه (بما فيها ربط متغيرات `shadcn/ui`: `--primary`, `--secondary`, `--destructive`, `--ring`, `--input`, `--radius`)، والالتزام بأزواج التباين (`bg-accent text-on-accent`، `bg-action text-on-action`، وهكذا).

---

## 2. متغيرات الألوان وربط Tailwind (`globals.css`)
يُنسخ هذا الملف بالكامل في `src/app/globals.css` داخل التطبيقات الثلاثة (`admin-app`, `client-app`, `technician-app`):

```css
@import "tailwindcss";

:root {
  --background: #f5f7ff;
  --foreground: #14142b;
  --muted: #4b5563;
  --muted-foreground: #4b5563;
  --accent: #3b5fe3;
  --on-accent: #ffffff;
  --action: #22c55e;
  --on-action: #14142b;
  --warning: #f59e0b;       /* كهرماني — إشارات التنبيه والأذونات */
  --on-warning: #14142b;
  --danger: #ef4444;
  --on-danger: #ffffff;
  --card: #ffffff;
  --border: #c9d0e4;
  /* سلم الأسطح: في الوضع الفاتح يميز --elevated درجة باردة خفيفة (#f8faff) عن --card و --popover (#ffffff) مع الظلال؛
     في الوضع الغامق تُحمَل بدرجات إضاءة متصاعدة. */
  --elevated: #f8faff;
  --popover: #ffffff;
  --border-strong: #b8c1dc;
  /* ألوان الرسوم البيانية — منفصلة عن accent/action حتى تبقى مرئية بتباين
     3:1 كعناصر رسومية على السطح الأفتح في الثيمين. */
  --chart-1: #3b5fe3;
  --chart-2: #16a34a;
  --chart-label: #5d6674;
  --card-shadow: 0 8px 24px rgba(20, 20, 43, 0.12);
  --bar-shadow: 0 -8px 24px rgba(20, 20, 43, 0.12);
  --radius-card: 1rem;
  --cat-1: #3b5fe3;  /* أزرق */
  --cat-2: #0ea5a4;  /* فيروزي */
  --cat-3: #f59e0b;  /* كهرماني */
  --cat-4: #8b5cf6;  /* بنفسجي */
  --cat-5: #ef4444;  /* أحمر */
  --cat-6: #ec4899;  /* وردي */
  --cat-7: #22c55e;  /* أخضر */
  --cat-8: #f97316;  /* برتقالي */
  --cat-9: #06b6d4;  /* سماوي */
  --cat-10: #a855f7; /* أرجواني */
  --cat-11: #84cc16; /* ليموني */
  --cat-12: #6366f1; /* نيلي */

  /* ربط متغيرات shadcn/ui بـ Semantic Tokens الأصلية */
  --primary: var(--accent);
  --primary-foreground: var(--on-accent);
  --secondary: var(--elevated);
  --secondary-foreground: var(--foreground);
  --destructive: var(--danger);
  --destructive-foreground: var(--on-danger);
  --ring: var(--accent);
  --input: var(--border-strong);
  --radius: var(--radius-card);

  color-scheme: light;
}

.dark {
  --background: #10131f;
  --foreground: #f2f4ff;
  --muted: #b0b8d4;
  --muted-foreground: #b0b8d4;
  --accent: #5b7fff;
  --on-accent: #10131f;
  --action: #34d399;
  --on-action: #10131f;
  --warning: #fbbf24;       /* كهرماني فاتح أكثر إضاءة للوضع الغامق */
  --on-warning: #10131f;
  --danger: #f87171;
  --on-danger: #10131f;
  --card: #181c2c;
  --border: #262b45;
  /* سلم أسطح غامق: background ← card ← elevated ← popover (الأعلى إضاءة). */
  --elevated: #1e2338;
  --popover: #252b44;
  --border-strong: #39426b;
  /* ألوان رسوم غامقة أفتح من ألوان الوضع الفاتح لثبات الوزن البصري. */
  --chart-1: #6f8dff;
  --chart-2: #41d8a4;
  --chart-label: #9ca3c4;
  --card-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  --bar-shadow: 0 -8px 24px rgba(0, 0, 0, 0.45);

  /* ربط متغيرات shadcn/ui في الوضع الغامق */
  --primary: var(--accent);
  --primary-foreground: var(--on-accent);
  --secondary: var(--elevated);
  --secondary-foreground: var(--foreground);
  --destructive: var(--danger);
  --destructive-foreground: var(--on-danger);
  --ring: var(--accent);
  --input: var(--border-strong);

  color-scheme: dark;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-on-accent: var(--on-accent);
  --color-action: var(--action);
  --color-on-action: var(--on-action);
  --color-warning: var(--warning);
  --color-on-warning: var(--on-warning);
  --color-danger: var(--danger);
  --color-on-danger: var(--on-danger);
  --color-card: var(--card);
  --color-border: var(--border);
  --color-elevated: var(--elevated);
  --color-popover: var(--popover);
  --color-border-strong: var(--border-strong);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-label: var(--chart-label);
  --shadow-card: var(--card-shadow);
  --shadow-bar: var(--bar-shadow);
  --radius-card: var(--radius-card);
  --font-sans: var(--font-cairo), sans-serif;

  /* أسماء ألوان shadcn/ui للمطابقة البرمجية */
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-ring: var(--ring);
  --color-input: var(--input);
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
}

body {
  background-color: var(--background);
  color: var(--foreground);
}
```

---

## 3. الطباعة والخطوط (Typography)
- **الخط:** `Cairo` عبر `next/font/google` بالأوزان: `400` (عادي)، `600` (متوسط)، `700` (عريض).
- **أرقام الهاتف والواتساب:** تأخذ دائماً `dir="ltr"` ومحاذاة `text-right` (أو `text-center` داخل الأزرار) مع `inputMode="tel"` في حقول الإدخال لمنع انقلاب الرقم.
- **مقياس النصوص الموحد:**

| العنصر | الكلاسات | الاستخدام |
|---|---|---|
| عنوان الصفحة (H1) | `text-xl md:text-2xl font-bold leading-snug` | عنوان الصفحة الرئيسية أو اللوحة |
| عنوان القسم (H2) | `text-lg font-bold` | عناوين الأقسام والنماذج |
| عنوان الكارت (H3) | `text-base font-bold` | اسم الصنايعي داخل الكارت |
| النص الأساسي والمدخلات | `text-base font-normal leading-relaxed` | `16px` — يمنع الزوم التلقائي على الموبايل |
| التسميات والتفاصيل (Labels) | `text-sm font-semibold` | عناوين الحقول، المهنة والمنطقة |
| النصوص المساعدة والشارات | `text-xs font-semibold` | التواريخ، الشارات، الملاحظات تحت الحقول |

---

## 4. الشبكة، المسافات، وسلّم الأسطح (Layout & Elevation)
- **حاوية المحتوى:**
  - `client-app`: `max-w-5xl mx-auto px-4` للدليل العام.
  - `technician-app`: معمارية متجاوبة تبدأ بالموبايل (`max-w-lg mx-auto px-4` على `< lg`)، وتتمدد على الشاشات الكبيرة (`lg+`) إلى `max-w-5xl` في `/login` و `/onboarding` وإلى `max-w-7xl` مع شريط تنقل جانبي ثابت (`Sticky RTL Navigation Rail`) ومساحة عمل متعددة الأعمدة في `/dashboard`.
  - `admin-app`: الشاشات الإدارية مع القائمة الجانبية الثابتة (`w-64`).
- **شبكة كروت الصنايعية:**
  - موبايل: عمود واحد (`grid-cols-1 gap-4`).
  - تابلت (`md`): عمودان (`md:grid-cols-2 gap-5`).
  - ديسكتوب (`lg`): 3 أعمدة (`lg:grid-cols-3 gap-5`).
- **إيقاع المسافات (Spacing Rhythm):**
  - حشو الكارت الداخلي: `p-4` على الموبايل و `p-5` على الديسكتوب.
  - المسافة بين حقول الفورم: `space-y-4`.
  - المسافة بين الأقسام الرئيسية: `space-y-6`.
- **سلّم الأسطح (Surface Hierarchy — يُستخدم بالترتيب):**
  1. `bg-background` ← خلفية الصفحة.
  2. `bg-card border border-border rounded-[var(--radius-card)] shadow-[var(--card-shadow)]` ← الكروت، الفورمات، الجداول.
  3. `bg-elevated border border-border` ← الهيدر الثابت، شريط الفلاتر، الشريط السفلي (`shadow-[var(--bar-shadow)]`).
  4. `bg-popover border border-border-strong shadow-[var(--card-shadow)]` ← النوافذ المنبثقة (Modals)، القوائم المنسدلة، إشعارات Toast.
- **ألوان المهن الديناميكية:** كل مهنة تأخذ لوناً تلقائياً من `--cat-1` إلى `--cat-12` بناءً على `(sort_order % 12) + 1` لتلوين خلفية أيقونة المهنة أو حرف الصورة الافتراضي للصنايعي.

---

## 5. مواصفات المكونات القياسية (Component Recipes)

### أ) الأزرار (Buttons)
- الحد الأدنى للارتفاع: `min-h-12` (`48px`) على الموبايل، حواف `rounded-xl`، خط `font-semibold text-base`، مع `disabled:opacity-50 disabled:cursor-not-allowed` وحالة تحميل (Spinner + نص «جاري التنفيذ...»).
- **زر أساسي / اتصال (`Primary`):** `bg-accent text-on-accent hover:opacity-90`.
- **زر واتساب / قبول (`Action`):** `bg-action text-on-action hover:opacity-90`.
- **زر ثانوي (`Secondary`):** `bg-elevated text-foreground border border-border-strong hover:bg-popover`.
- **زر خطر / رفض / إيقاف (`Danger`):** `bg-danger text-on-danger hover:opacity-90`.

### ب) حقول الإدخال (Inputs & Selects)
- الارتفاع: `min-h-12 w-full rounded-xl bg-elevated border border-border-strong px-3.5 text-base text-foreground placeholder:text-muted-foreground`.
- عند التركيز (`focus`): `focus:outline-none focus:ring-2 focus:ring-accent focus:border-accent`.
- في حالة الخطأ: `border-danger` مع رسالة خطأ أسفل الحقل `text-xs text-danger mt-1`.
- التسمية (`<label>`): تكون دائماً أعلى الحقل بمسافة `mb-1.5 block text-sm font-semibold`.

### ج) صندوق رفع الصور والكاميرا (ID Card & Receipt Uploader)
- حاوية بحدود متقطعة: `border-2 border-dashed border-border-strong bg-elevated rounded-[var(--radius-card)] p-5 text-center`.
- يدعم خاصية `accept="image/jpeg,image/png,image/webp"` و `capture="environment"` لفتح كاميرا الموبايل مباشرة، مع رفض صيغة `HEIC/HEIF` (بفحص Magic Bytes) وضغط الصورة في المتصفح إلى **أقل من `400KB`** قبل تمريرها لـ Server Actions، وبحدود مخازن Storage: **`500KB`** (`512000` بايت) لمخزني `id-cards` و `avatars` و **`750KB`** (`768000` بايت) لمخزن `receipts`.
- **الحالات الثلاث للمكون:**
  1. **فارغ:** أيقونة كاميرا (`Camera`) + عبارة «اضغط لتصوير البطاقة أو اختيار صورة» + سطر مساعد («JPG أو PNG أو WebP — تُضغط تلقائياً لأقل من 400 كيلوبايت»).
  2. **معاينة قبل الرفع:** عرض الصورة المختارة بشكل واضح مع زرين تحتها («تغيير الصورة» / «تأكيد»).
  3. **مقفل (بعد القبول للبطاقة):** إخفاء زر التغيير وعرض شارة «حساب معتمد — البطاقة مقفلة».

### د) شارات الحالة والتوثيق (Status & Verification Badges)
- شكل موحد: `inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold`.
- **شارة التوثيق اليدوي (`is_verified = true`):** شارة «موثق» (`ShieldCheck`) وتُعرض حصراً عند `is_verified === true`؛ بينما حالة القبول العام في الدليل (`verification_status = 'approved'`) توصف بـ **«حساب معتمد»** أو **«فني معتمد»** ولا تعطي شارة «موثق» تلقائياً.
- `approved` / **نشط / حساب معتمد:** `bg-action text-on-action`.
- `pending` / **قيد المراجعة:** `bg-warning text-on-warning`.
- `rejected` / **مرفوض:** `bg-danger text-on-danger`.
- **منتهي الاشتراك:** `bg-elevated text-muted-foreground border border-border-strong`.

### هـ) حالات التحميل والفراغ والإشعارات
- **حالة التحميل (Skeleton):** مربعات بنفس مقاس كارت الصنايعي بسطح `bg-elevated animate-pulse rounded-[var(--radius-card)]` بدلاً من شاشة بيضاء فارغة.
- **حالة عدم وجود نتائج (Empty State):** كارت في المنتصف بأيقونة بحث + رسالة واضحة («لا يوجد صنايعية متاحين في هذه المنطقة حالياً») + زر ثانوي («عرض كل المناطق»).
- **الإشعارات (Toast):** تظهر أعلى الشاشة في الموبايل بسطح `bg-popover border border-border-strong` مع شريط جانبي بلون الحالة (`--action` للنجاح، `--danger` للخطأ).
- **النوافذ المنبثقة ومعاينة الصور (Modals / Drawers / Lightbox):** خلفية التعتيم المعتمدة هي `bg-black/60` للنوافذ المنبثقة والـ Drawers و `bg-black/75` للـ Lightbox، وصندوق `bg-popover border border-border-strong rounded-[var(--radius-card)]` يعرض المحتوى أو صورة البطاقة/الإيصال بكامل العرض مع زر تكبير/إغلاق وأزرار القرار أسفلها.

---

## 6. هيكل الشاشات (Screen Blueprints)

### أ) مشروع الكلاينت / الدليل العام (`client-app` — بورت `3000`)
*(تطبيق الدليل العام للزوار — تصفح واتصال بدون تسجيل دخول، مع جزيرة مصادقة اختيارية للعملاء لإكمال الملف وإضافة التقييمات)*
1. **الهيدر (`Sticky Topbar`):** ارتفاع `64px`، خلفية `bg-elevated border-b border-border`.
   - يميناً: اسم وشعار المنصة + روابط التصفح والبحث السريع (`SearchModal`) والمفضلة (`/favorites`).
   - يساراً: زر تبديل الثيم (شمس/قمر) + حساب العميل الاختياري (`/login` / `/account`) + زر بارز «انضم كصنايعي» (`bg-accent text-on-accent`) يوجه مباشرة إلى بوابة الصنايعية المستقلة `technician-app` (بورت `3002`).
2. **الصفحة الرئيسية والدليل العام (`/`, `/categories/[slug]`, `/search`):**
   - **شريط الفلاتر:** قائمتان منسدلتان واضحتان (**المهنة** + **المنطقة**) + البحث النصي + مفتاح/فلتر **«موثق فقط» (`?verified=1`)** في الفلاتر الجانبية (ديسكتوب) وشريط/نافذة الفلاتر (موبايل) مع شرائح سريعة (Pills) لأشهر المهن بلون `--cat-*`.
   - **قائمة كروت الصنايعية:** تقرأ حصرياً من View `public_technicians` (شاملاً `is_verified`) بترقيم صفحات قياسي **`PAGE_SIZE = 12`** (`ITEMS_PER_PAGE = 12`) عبر مكون `<Pagination />`. كل كارت يحتوي بالترتيب على:
     - الصف العلوي: صورة دائرية `56×56px` (أو حرف أول بلون المهنة) + الاسم + شارة «موثق» (`ShieldCheck` **حصراً عند `is_verified === true`**) + التقييم وعدد المراجعات + سطر المهنة والمنطقة (`text-muted-foreground`).
     - الوسط: سطران كحد أقصى من النبذة (`line-clamp-2`).
     - الأسفل: زرّان متساويان بعرض 50% لكل زر: **اتصال** (`bg-accent`) + **واتساب** (`bg-action`) مغلفان بـ `TrackedContactLink` لتسجيل النقرات في `POST /api/track` + `GA4`. الضغط على اسم أو صورة الصنايعي يفتح صفحة البروفايل الكاملة.
   - **حالة عدم وجود نتائج (Empty State):** كارت مرتب بأيقونة وزر استعادة كل المناطق / مسح الفلاتر.
3. **صفحة بروفايل الصنايعي (`/technicians/[id]`):**
   - زر رجوع للدليل، صورة أكبر (`88×88px`)، الاسم وشارة «موثق» (حصراً عند `is_verified === true`)، المهنة والمنطقة، النبذة الكاملة، ملخص التقييمات وتوزيع النجوم، قائمة التقييمات المنشورة (`public_technician_reviews`) مع نموذج إضافة/تعديل التقييم للعميل المسجل، ومكون `TechnicianTracker` المخفي.
   - **شريط تواصل ثابت أسفل الشاشة على الموبايل** (`fixed bottom-0 bg-elevated shadow-[var(--bar-shadow)] border-t border-border p-3`) يحتوي على زري **اتصال مباشر (`tel:`)** و**واتساب (`wa.me/`)**.
4. **شاشات حساب العميل الاختياري (`/login`, `/forgot-password`, `/reset-password`, `/complete-profile`, `/account`):**
   - نماذج مصادقة معزولة بالبريد الإلكتروني أو Google Sign-In وإكمال/تعديل الاسم ورقم الهاتف الاختياري في `client_profiles` (دون تعطيل التصفح العام للزوار).
5. **صفحة «اطلب فني عبر المنصة» (`/request-technician`):**
   - قسم علوي للتواصل المباشر مع إدارة المنصة (واتساب واتصال هاتفي)، وقسم سفلي للنموذج السريع (الاسم، الموبايل `dir="ltr"`، التخصص من `categories` أو خيار «تخصص آخر» للكتابة اليدوية، المنطقة، الوقت المفضل، والوصف الاختياري)، مع بطاقة تأكيد تعرض الرقم المرجعي (`REQ-XXXXXXXX`) وزر تأكيد عبر واتساب، وإخفاء زر الواتساب العائم داخل هذه الصفحة، وتوفير نقاط دخول سياقية أسفل صفحات التصنيفات وحالات الفراغ والبحث وقسم المساعدة بالرئيسية والفوتر (ومنعها في الـ Navbar وصفحات `/technicians/[id]`).

### ب) مشروع بوابة الصنايعية (`technician-app` — بورت `3002`)
1. **الهيدر (`Sticky Topbar`):** ارتفاع `64px`، خلفية `bg-elevated border-b border-border`.
   - يميناً: شعار المنصة ورابط للعودة للدليل العام.
   - يساراً: زر تبديل الثيم + زر تسجيل الخروج (`signOut({ scope: "local" })`) للمسجلين.
2. **صفحات دخول الصنايعية (`/login`, `/forgot-password`, `/reset-password`):**
   - حاوية متجاوبة (`max-w-lg` على الموبايل تتمدد إلى `max-w-5xl` على الديسكتوب) تضم كارت الدخول المركزي: زر كبير بارز **المتابعة بحساب جوجل** أولاً، ثم فاصل («أو بالبريد الإلكتروني»)، ثم حقول البريد وكلمة المرور مع تبويب بسيط بين «تسجيل دخول» و«حساب جديد» وحماية Turnstile/hCaptcha ومهلة 60 ثانية لإعادة الإرسال، مع `RoleConflictCard` إذا دخل حساب أدمن أو عميل.
3. **صفحة إكمال البيانات (`/onboarding`):**
   - حاوية متجاوبة (`max-w-lg` على الموبايل تتمدد إلى `max-w-5xl` على الديسكتوب) تضم إشعار خصوصية ثابت من 3 نقاط أعلى مكون رفع البطاقة، وفورم نظيف: الاسم الكامل ← المهنة ← المنطقة (واحدة فقط) ← رقم الموبايل ← رقم الواتساب (مع خيار «نفس رقم الموبايل») ← نبذة مختصرة ← صورة شخصية (اختيارية) ← **صندوق تصوير/رفع وجه البطاقة** (ضغط `< 400KB` ورفض HEIC) ← زر «إرسال للمراجعة».
4. **لوحة الصنايعي (`/dashboard`):**
   - هيكل متجاوب يبدأ بعمود واحد (`max-w-lg`) على `< lg`، ويتمدد على `lg+` إلى `max-w-7xl` مع شريط تنقل جانبي ثابت (`Sticky RTL Navigation Rail`) ومساحة عمل متعددة الأعمدة.
   - **بطاقة الظهور ذات الـ 5 شروط (`VisibilityStatusCard`):** تفحص وتعرض حالة شروط الظهور الخمسة (`verification_status`، `is_active`، `subscription_ends_at`، تفعيل المهنة، تفعيل المنطقة) مع زر إجراء علاجي واضح عند الاختفاء، وشارة منفصلة لحالة التوثيق (`is_verified`)، ونموذج إعادة رفع البطاقة المرفوضة (`RejectedIdReuploadForm`) عند الرفض.
   - **مشاركة الصفحة والمعاينة وتذكير التقويم:** زر **«مشاركة صفحتي»** (مفعّل فقط عند الظهور في الدليل)، ورابط **«معاينة صفحتي»** (`?src=tech_preview`)، وزر تنزيل تذكير تقويم `.ics` قبل انتهاء الاشتراك بـ 3 أيام.
   - **بطاقة التفاعل (`EngagementStatsCard`):** تعرض إحصائيات 30 يوماً (المشاهدات، نقرات الاتصال، نقرات الواتساب) مع تفصيل النشاط اليومي (14/30 يوماً) وآخر توقيت لكل تفاعل (`last_view_at`, `last_call_at`, `last_whatsapp_at`) دون أي بيانات شخصية للزوار، وفق **قاعدة `< 5` الهجينة**: تظهر العدادات والرسوم فوراً عند `calls30d + whatsapp30d >= 1`، وتُخفى الأرقام (مع عرض مؤشر التقدم وقائمة تحسين الملف والمشاركة) فقط عند `calls30d + whatsapp30d = 0` و `views30d < 5`.
   - **التقييمات والإبلاغ (`ReviewsReadOnlyList`):** قائمة التقييمات المنشورة للقراءة فقط مع زر **«الإبلاغ عن تقييم»** يفتح محادثة واتساب جاهزة مع الإدارة.
   - **قسم تجديد الاشتراك (`SubscriptionPlansSection` & `ReceiptUploadForm`):**
     1. عرض الباقات الأربع (`1m`: 500 ج.م، `3m`: 1,350 ج.م، `6m`: 2,400 ج.م، `1y`: 4,200 ج.م) مع بيانات فودافون كاش وإنستاباي القابلة للنسخ.
     2. زر **تجديد عبر واتساب الإدارة** (يفتح رسالة جاهزة فيها اسم الصنايعي والباقة).
     3. **فورم رفع إيصال الدفع** (صندوق رفع الصورة + ملاحظة اختيارية + زر إرسال) وأسفله جدول/قائمة بآخر طلبات الإيصالات وحالتها. يُخفى النموذج تلقائياً عند وجود طلب `pending`.
   - **قسم تعديل بياناتي (`ProfileEditForm`):** فورم مبسط لتعديل رقم الهاتف، الواتساب، المنطقة، النبذة، والصورة الشخصية فقط (مع عرض الاسم والمهنة مقفلين بعد القبول).

### ج) مشروع الأدمن (`admin-app` — بورت `3001`)
1. **الهيكل العام:** قائمة جانبية ثابتة يميناً (`w-64 bg-elevated border-l border-border`) تتحول لـ Drawer على الموبايل، بها **8 روابط**: **الرئيسية** (`/`)، **الصنايعية والتوثيق** (`/technicians`)، **الاشتراكات والإيصالات** (`/subscriptions`)، **المهن والمناطق** (`/taxonomy`)، **رسائل التواصل** (`/messages`)، **طلبات الفنيين** (`/service-requests`)، **التقييمات** (`/reviews`)، و**العملاء** (`/users`) + زر تبديل الثيم وتسجيل الخروج.
2. **الرئيسية (`/`):** بطاقات الأرقام السريعة (بما فيها إجمالي المشاهدات ونقرات التواصل لـ 30 يوماً، وبطاقة الاشتراكات القريبة من الانتهاء `<= 5` أيام التي تربط إلى `/technicians?tab=expiring`، وتنبيه طلبات الفنيين الجديدة إلى `/service-requests?tab=new`) مع رسم/مؤشرات `--chart-1` و `--chart-2`.
3. **شاشة التوثيق والصنايعية (`/technicians`):**
   - تبويبات فلترة (`الكل` / `قيد المراجعة` / `نشط` / `منتهي` / `مرفوض` / **`قارب على الانتهاء (≤ 5 أيام)` (`?tab=expiring`)**).
   - تنبيه أعلى تبويب `expiring` حول الحد اليومي الموصى به لرسائل واتساب (`3–5` يومياً)، وزر واتساب برسالة تذكير مملوءة + زر «تم التذكير» (`last_expiry_reminder_at`).
   - في كل صف/كارت: معاينة البطاقة (Signed URL + قبول اعتماد البطاقة عبر `approve_technician` بدون فترة تجريبية تلقائية حيث يلزم تفعيل باقة مدفوعة بعد القبول للظهور في الدليل / رفض مع سبب)، زر **تبديل شارة «موثق» (`is_verified`)**، نافذة **إحصائيات التفاعل** (`TechnicianEngagementModal`)، زر **تمديد الاشتراك** بشبكة 4 باقات (`30 / 90 / 180 / 365` يوماً)، زر **إيقاف/تفعيل**، تمييز الأرقام المكررة (`01xxxxxxxxx`)، وزر **حذف نهائي محصور حصراً على السجلات المضافة إدارياً (`user_id IS NULL`)** عبر نافذة تحذير (`ConfirmDeleteUnclaimedModal`) تعرض عدد التقييمات والأيام المتبقية.
4. **شاشة طلبات الإيصالات (`/subscriptions`):** قائمة بالطلبات ← زر **عرض الإيصال** (`ReceiptModal` يعرض Signed URL + ملخص الباقة `plan_code` و `requested_days` و `expected_amount_egp`) ← زر **قبول وتمديد حسب الباقة تلقائياً** (مع خيارات تعديل `[30, 90, 180, 365]` بشرط إدخال ملاحظة) أو **رفض مع ملاحظة**.
5. **شاشات المهن والمناطق (`/taxonomy`)، رسائل التواصل (`/messages`)، طلبات الفنيين (`/service-requests`)، التقييمات (`/reviews`)، والعملاء (`/users`):** إدارة المهن والمناطق، الرد على رسائل الزوار، متابعة طلبات توفير الفنيين وتحديث حالتها وملاحظاتها والتواصل مع العملاء، نشر/إخفاء/حذف التقييمات، وحظر أو تطهير حسابات العملاء.

---

## 7. آلية تبديل الثيم (Theme Toggle)
- الوضع الافتراضي عند أول زيارة هو الوضع الفاتح (`light`).
- عند ضغط زر التبديل، يُضاف أو يُزال كلاس `dark` من عنصر `<html>` ويُحفظ الاختيار في `localStorage` تحت مفتاح `theme`.
- يُوضع سكريبت صغير داخل `<head>` في `layout.tsx` لقراءة `localStorage` قبل الرسم الأول لمنع وميض الألوان (FOUC).