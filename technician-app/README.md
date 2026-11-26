# بوابة الصنايعية — دليل الصنايعية (`technician-app`)

تطبيق بوابة الصنايعية المستقل على المنفذ `3002` لإدارة التسجيل، توثيق البطاقة، متابعة حالة الظهور والتفاعل، وتجديد الاشتراك.

## التشغيل المحلي

```bash
npm install
npm run dev
```

يفتح التطبيق على: [http://localhost:3002](http://localhost:3002)

## المتغيرات المطلوبة

انسخ `.env.example` إلى `.env.local` (غير متتبّع في Git) واملأ قيم Supabase ورابط `client-app` ومفتاح `REVALIDATION_SECRET`.
