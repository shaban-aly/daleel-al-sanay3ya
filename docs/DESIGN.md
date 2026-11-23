# DESIGN.md — نظام التصميم ومواصفات الواجهات (MVP)

## 1. المبادئ الحاكمة (Design Rules)
- **الموبايل أولاً (Mobile-First):** كل شاشة في `client-app` و `technician-app` تُبنى أولاً لشاشة موبايل (`360px`–`430px`) ثم تتمدد للشاشات الأكبر.
- **عربي بالكامل (RTL):** تفعيل `lang="ar" dir="rtl"` في `<html>` في التطبيقات الثلاثة (`admin-app`, `client-app`, `technician-app`)، بلغة مصرية/عربية بسيطة خالية من المصطلحات الإنجليزية.
- **الأيقونات:** استخدام `lucide-react` فقط بسمك موحد (`strokeWidth={2}`).
- **نظام الثيمين عبر المتغيرات فقط (Strict Token Rule):**
  - ممنوع كتابة ألوان Tailwind الخام (`bg-white`, `bg-gray-100`, `text-slate-900`, `bg-blue-600`).
  - ممنوع كتابة `dark:...` يدوياً في المكونات.
  - الالتزام التام بالكلاسات الدلالية المعرّفة في `@theme inline` أدناه، والالتزام بأزواج التباين (`bg-accent text-on-accent`، `bg-action text-on-action`، وهكذا).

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
  /* سلم الأسطح: الإضافة أعلى من الكارت في الوضع الفاتح تُحمَل بالظلال؛
     في الوضع الغامق تُحمَل بدرجات إضاءة متصاعدة. */
  --elevated: #ffffff;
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
- **حاوية المحتوى:** `max-w-5xl mx-auto px-4` للدليل العام في `client-app`، و `max-w-lg mx-auto px-4` لصفحات الدخول والتسجيل ولوحة الصنايعي في `technician-app`، والشاشات الإدارية في `admin-app`.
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
- يدعم خاصية `accept="image/jpeg,image/png,image/webp"` و `capture="environment"` لفتح كاميرا الموبايل مباشرة.
- **الحالات الثلاث للمكون:**
  1. **فارغ:** أيقونة كاميرا (`Camera`) + عبارة «اضغط لتصوير البطاقة أو اختيار صورة» + سطر مساعد («JPG أو PNG — بحد أقصى 5 ميجا»).
  2. **معاينة قبل الرفع:** عرض الصورة المختارة بشكل واضح مع زرين تحتها («تغيير الصورة» / «تأكيد»).
  3. **مقفل (بعد القبول للبطاقة):** إخفاء زر التغيير وعرض شارة «تم التوثيق — البطاقة مقفلة».

### د) شارات الحالة (Status Badges)
- شكل موحد: `inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold`.
- `approved` / **نشط / موثّق:** `bg-action text-on-action`.
- `pending` / **قيد المراجعة:** `bg-warning text-on-warning`.
- `rejected` / **مرفوض:** `bg-danger text-on-danger`.
- **منتهي الاشتراك:** `bg-elevated text-muted-foreground border border-border-strong`.

### هـ) حالات التحميل والفراغ والإشعارات
- **حالة التحميل (Skeleton):** مربعات بنفس مقاس كارت الصنايعي بسطح `bg-elevated animate-pulse rounded-[var(--radius-card)]` بدلاً من شاشة بيضاء فارغة.
- **حالة عدم وجود نتائج (Empty State):** كارت في المنتصف بأيقونة بحث + رسالة واضحة («لا يوجد صنايعية متاحين في هذه المنطقة حالياً») + زر ثانوي («عرض كل المناطق»).
- **الإشعارات (Toast):** تظهر أعلى الشاشة في الموبايل بسطح `bg-popover border border-border-strong` مع شريط جانبي بلون الحالة (`--action` للنجاح، `--danger` للخطأ).
- **النافذة المنبثقة لمعاينة الصور (Lightbox Modal):** خلفية معتمة `bg-black/75`، وصندوق `bg-popover border border-border-strong rounded-[var(--radius-card)]` يعرض صورة البطاقة أو الإيصال بكامل العرض مع زر تكبير/إغلاق وأزرار القرار أسفلها.

---

## 6. هيكل الشاشات (Screen Blueprints)

### أ) مشروع الكلاينت / الدليل العام (`client-app` — بورت `3000`)
*(ملاحظة: هذا التطبيق مخصص للعملاء الزوار فقط، وهو **خالٍ تماماً من Auth أو تسجيل الدخول أو لوحة التحكم**)*
1. **الهيدر (`Sticky Topbar`):** ارتفاع `64px`، خلفية `bg-elevated border-b border-border`.
   - يميناً: اسم وشعار المنصة.
   - يساراً: زر تبديل الثيم (شمس/قمر) + زر بارز «انضم كصنايعي» (`bg-accent text-on-accent`) يوجه مباشرة إلى بوابة الصنايعية المستقلة `technician-app` (بورت `3002`). **لا توجد أي أزرار دخول أو لوحة مستخدم هنا**.
2. **الصفحة الرئيسية (الدليل العام):**
   - **شريط الفلاتر:** قائمتان منسدلتان واضحتان (**المهنة** + **المنطقة**) في كارت أعلى الصفحة مع شرائح سريعة (Pills) لأشهر المهن بلون `--cat-*`.
   - **قائمة كروت الصنايعية:** تقرأ حصرياً من View `public_technicians` بحد أقصى 20 سجلاً لكل دفعة (`LIMIT 20`). كل كارت يحتوي بالترتيب على:
     - الصف العلوي: صورة دائرية `56×56px` (أو حرف أول بلون المهنة) + الاسم + شارة «موثّق» + سطر المهنة والمنطقة (`text-muted-foreground`).
     - الوسط: سطران كحد أقصى من النبذة (`line-clamp-2`).
     - الأسفل: زرّان متساويان بعرض 50% لكل زر: **اتصال** (`bg-accent`) + **واتساب** (`bg-action`). الضغط على اسم أو صورة الصنايعي يفتح صفحة البروفايل الكاملة.
   - **زر "تحميل المزيد" (Load More):** يظهر أسفل القائمة لجلب الدفعات التالية بسلاسة.
   - **حالة عدم وجود نتائج (Empty State):** كارت مرتب بأيقونة وزر استعادة كل المناطق.
3. **صفحة بروفايل الصنايعي (`/technicians/[id]`):**
   - زر رجوع للدليل، صورة أكبر (`88×88px`)، الاسم وشارة «موثّق»، المهنة والمنطقة، النبذة الكاملة بدون اختصار.
   - **شريط تواصل ثابت أسفل الشاشة على الموبايل** (`fixed bottom-0 bg-elevated shadow-[var(--bar-shadow)] border-t border-border p-3`) يحتوي على زري **اتصال مباشر (`tel:`)** و**واتساب (`wa.me/`)**.

### ب) مشروع بوابة الصنايعية (`technician-app` — بورت `3002`)
1. **الهيدر (`Sticky Topbar`):** ارتفاع `64px`، خلفية `bg-elevated border-b border-border`.
   - يميناً: شعار المنصة ورابط للعودة للدليل العام.
   - يساراً: زر تبديل الثيم + زر تسجيل الخروج للمسجلين.
2. **صفحة دخول الصنايعية (`/login`):**
   - كارت مركزي `max-w-md`: زر كبير بارز **المتابعة بحساب جوجل** أولاً، ثم فاصل («أو بالبريد الإلكتروني»)، ثم حقول البريد وكلمة المرور مع تبويب بسيط بين «تسجيل دخول» و«حساب جديد».
3. **صفحة إكمال البيانات (`/onboarding`):**
   - فورم واحد نظيف من عمود واحد: الاسم الكامل ← المهنة ← المنطقة (واحدة فقط) ← رقم الموبايل ← رقم الواتساب (مع خيار «نفس رقم الموبايل») ← نبذة مختصرة ← صورة شخصية (اختيارية) ← **صندوق تصوير/رفع وجه البطاقة** (مع ضغط الصورة بالمتصفح لأقل من 400KB) ← زر «إرسال للمراجعة».
4. **لوحة الصنايعي (`/dashboard`):**
   - **بطاقة الحالة (الأولى دائماً):** توضح حالة الحساب (`قيد المراجعة` / `مرفوض` مع صندوق سبب الرفض وزر إعادة رفع البطاقة بمسار زمني جديد / `نشط` مع عداد «متبقي X يوم في اشتراكك» / `منتهي الاشتراك`).
   - **قسم تجديد الاشتراك:** كارت مقسّم بوضوح لخيارين:
     1. زر **تجديد عبر واتساب الإدارة** (يفتح رسالة جاهزة فيها اسم الصنايعي).
     2. **فورم رفع إيصال الدفع** (صندوق رفع الصورة + ملاحظة اختيارية + زر إرسال) وأسفله جدول/قائمة صغيرة بآخر طلبات الإيصالات وحالتها. يُخفى النموذج تلقائياً في حال وجود طلب `pending`.
   - **قسم تعديل بياناتي:** فورم مبسط لتعديل رقم الهاتف، الواتساب، المنطقة، النبذة، والصورة الشخصية فقط.

### ج) مشروع الأدمن (`admin-app` — بورت `3001`)
1. **الهيكل العام:** قائمة جانبية ثابتة يميناً (`w-64 bg-elevated border-l border-border`) تتحول لـ Drawer على الموبايل، بها 4 روابط: **الرئيسية**، **الصنايعية والتوثيق**، **الاشتراكات والإيصالات**، **المهن والمناطق** + زر تبديل الثيم وتسجيل الخروج.
2. **الرئيسية:** 4 بطاقات أرقام سريعة (طلبات توثيق معلقة، إيصالات معلقة، صنايعية نشطين، اشتراكات منتهية) مع شريط/رسم بسيط باستخدام `--chart-1` و `--chart-2`.
3. **شاشة التوثيق والصنايعية:** تبويبات فلترة (`قيد المراجعة` / `نشط` / `مرفوض` / `الكل`)، وكل صف فيه زر **معاينة البطاقة** (يفتح Modal بالصورة المؤقتة عبر Signed URL + أزرار قبول مع تفعيل شهر تجريبي 30 يوماً / رفض مع حقل سبب) وزر **تمديد 30 يوم** وزر **إيقاف/تفعيل**، مع زر لإضافة صنايعي إدارياً.
4. **شاشة طلبات الإيصالات:** قائمة بالطلبات المعلقة ← زر **عرض الإيصال** (Modal عبر Signed URL) ← زر **قبول وتمديد 30 يوم** (ينفذ `approve_subscription_request`) أو **رفض مع ملاحظة**.
5. **شاشة المهن والمناطق:** قائمتان بسيطتان مع زر «إضافة» وزر تبديل التفعيل (`is_active`) وتعديل الاسم والترتيب.

---

## 7. آلية تبديل الثيم (Theme Toggle)
- الوضع الافتراضي عند أول زيارة هو الوضع الفاتح (`light`).
- عند ضغط زر التبديل، يُضاف أو يُزال كلاس `dark` من عنصر `<html>` ويُحفظ الاختيار في `localStorage` تحت مفتاح `theme`.
- يُوضع سكريبت صغير داخل `<head>` في `layout.tsx` لقراءة `localStorage` قبل الرسم الأول لمنع وميض الألوان (FOUC).