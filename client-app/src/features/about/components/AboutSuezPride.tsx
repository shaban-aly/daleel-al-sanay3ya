import { MapPin } from "lucide-react";

export function AboutSuezPride() {
  const neighborhoods = [
    { name: "حي الأربعين", desc: "قلب السويس النابض وأكبرها كثافة ونشاطاً حرفياً" },
    { name: "حي فيصل", desc: "امتداد عمراني حيوي وتنوع في الخدمات السكنية" },
    { name: "حي السويس", desc: "عراقة المدينة والمركز التجاري والإداري والتاريخي" },
    { name: "حي عتاقة", desc: "المناطق الصناعية والمجمعات السكنية الحديثة والساحلية" },
    { name: "حي الجناين", desc: "طبيعة ريفية أصيلة ونمو سكني متزايد شمال المحافظة" },
  ];

  return (
    <section className="border-t border-border bg-card/60 backdrop-blur-xs py-12 sm:py-16">
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-border bg-gradient-to-br from-card via-card to-accent/5 p-6 sm:p-10 lg:p-12 shadow-[var(--card-shadow)]">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-accent font-bold text-sm mb-3">
              <MapPin className="h-4.5 w-4.5" aria-hidden="true" />
              <span>السويس بلد الصمود والعمل</span>
            </div>

            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-foreground">
              معاً نصنع الفارق في كل بيت وكل حي بالسويس
            </h2>

            <p className="mt-4 text-base sm:text-lg leading-relaxed text-muted-foreground">
              دليل الصنايعية مش مجرد موقع على الإنترنت؛ ده مساحة مجتمعية مشتركة لكل أهل السويس. نجاح الفكرة واستمرارها بيعتمد بنسبة ١٠٠٪ على وعيكم وتفاعلكم:
            </p>

            <div className="mt-6 space-y-3 text-base text-muted-foreground">
              <div className="flex items-start gap-3">
                <span
                  dir="ltr"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent text-xs font-bold mt-0.5 tabular-nums font-mono"
                >
                  1
                </span>
                <p>
                  <strong className="text-foreground">لو أنت صاحب صنعة أو صنايعي شاطر:</strong> مكانك وسيرتك المهنية هنا. انضم للدليل مجاناً وخلي أهالي منطقتك يوصلوا لك برقمك المباشر.
                </p>
              </div>

              <div className="flex items-start gap-3">
                <span
                  dir="ltr"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent text-xs font-bold mt-0.5 tabular-nums font-mono"
                >
                  2
                </span>
                <p>
                  <strong className="text-foreground">لو أنت مواطن أو صاحب منزل:</strong> تصفح الدليل واطلب فنيك مباشرة عبر الهاتف أو واتساب، واعتمد على فنيين موثوقين ببطاقاتهم الشخصية.
                </p>
              </div>

              <div className="flex items-start gap-3">
                <span
                  dir="ltr"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/15 text-accent text-xs font-bold mt-0.5 tabular-nums font-mono"
                >
                  3
                </span>
                <p>
                  <strong className="text-foreground">شجع منتج بلدك وشباب بلدك:</strong> شارك الدليل مع أهلك ومعارفك في السويس، وساهم في بناء مجتمع محلي يدعم أبناءه ويكبر بيهم.
                </p>
              </div>
            </div>

            {/* بطاقات أحياء السويس الخمسة */}
            <div className="mt-8 pt-8 border-t border-border">
              <h3 className="text-base font-bold text-foreground mb-4">
                تغطية شاملة لكافة أحياء ومناطق المحافظة:
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                {neighborhoods.map((n, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-border bg-background p-3 text-center transition-colors hover:border-accent shadow-xs"
                  >
                    <div className="text-sm font-bold text-foreground">
                      {n.name}
                    </div>
                    <div className="mt-1 text-xs text-muted-foreground line-clamp-2">
                      {n.desc}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
