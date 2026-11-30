import {
  Phone,
  ShieldCheck,
  MapPin,
  Smartphone,
  Search,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react";

export function AboutFeatures() {
  const features = [
    {
      title: "تواصل مباشر وفوري",
      description:
        "اتصال هاتفي مباشر أو محادثة واتساب بنقرة زر واحدة، بدون وسيط وبدون أي انتظار أو تسجيل معقد.",
      icon: Phone,
      accent: "bg-action text-on-action",
    },
    {
      title: "اعتماد وتوثيق الحسابات",
      description:
        "مراجعة إدارية دقيقة لبيانات الفني ورقم الهاتف قبل تفعيل الحساب لمنحه صفة «حساب معتمد»، مع شارة «موثّق» الخاصة بعد التحقق اليدوي الإضافي.",
      icon: ShieldCheck,
      accent: "text-accent bg-accent/10",
    },
    {
      title: "تغطية جغرافية لأحياء السويس",
      description:
        "تصفية فورية حسب أحياء المحافظة: الأربعين، فيصل، السويس، عتاقة، والجناين؛ لتصل لأقرب فني لبيتك في أقل وقت.",
      icon: MapPin,
      accent: "bg-action text-on-action",
    },
    {
      title: "تطبيق ويب خفيف وسريع",
      description:
        "منصة فائقة السرعة تعمل بكفاءة على جميع الهواتف الذكية وأضعف شبكات المحمول دون أي بطء.",
      icon: Smartphone,
      accent: "text-accent bg-accent/10",
    },
    {
      title: "بحث فوري وفلاتر ذكية",
      description:
        "محرك بحث مرن يتيح البحث بالاسم أو المهنة أو الحي مع روابط ومسارات URL قابلة للمشاركة بسهولة.",
      icon: Search,
      accent: "bg-action text-on-action",
    },
    {
      title: "مجاني بالكامل للعملاء",
      description:
        "لا نفرض أي رسوم أو عمولات على أصحاب المنازل أو المتصلين نهائياً، التواصل حر ومباشر بين الطرفين.",
      icon: CheckCircle2,
      accent: "text-accent bg-accent/10",
    },
    {
      title: "بيانات محدثة وموثوقة",
      description:
        "متابعة دورية مستمرة للتأكد من استمرارية صلاحية أرقام الهواتف وتحديث بيانات المهن والمناطق.",
      icon: Clock,
      accent: "bg-action text-on-action",
    },
    {
      title: "واجهة عربية مريحة",
      description:
        "تصميم عصري متناسق بخط Cairo الأصيل يدعم الوضعين الفاتح والداكن لراحة عين المستخدم.",
      icon: Sparkles,
      accent: "text-accent bg-accent/10",
    },
  ];

  return (
    <section className="border-y border-border bg-card/40 py-12 sm:py-16 lg:py-20">
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
            مميزات وإمكانيات دليل الصنايعية
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            صممنا كل ميزة في المنصة لتلبي احتياجاً حقيقياً في السويس، ولتفتح آفاق عمل جديدة لكل صنايعي شاطر.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {features.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={index}
                className="group flex flex-col justify-between rounded-[var(--radius-card)] border border-border bg-card p-5 sm:p-6 shadow-xs transition-all hover:border-accent/50 hover:shadow-[var(--card-shadow)]"
              >
                <div>
                  <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl ${item.accent}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
