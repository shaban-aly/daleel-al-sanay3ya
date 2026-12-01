import Link from "next/link";
import { ShieldCheck, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { FooterInstallButton } from "./FooterInstallButton";
import { TechnicianPortalLink } from "./TechnicianPortalLink";
import {
  APP_NAME,
  APP_DESCRIPTION,
  getAdminContact,
  getTechnicianPortalUrl,
  DEVELOPER_NAME,
  DEVELOPER_WEBSITE_URL,
} from "@/lib/constants";
import { getPublicAppSettings } from "@/lib/settings";
import { formatPhoneNumber } from "@/lib/utils";

export async function Footer() {
  const currentYear = new Date().getFullYear();
  const publicSettings = await getPublicAppSettings();
  const adminContact = getAdminContact({
    phone: publicSettings.admin_phone,
    whatsapp: publicSettings.admin_whatsapp,
  });
  const portalUrl = getTechnicianPortalUrl();

  return (
    <footer className="border-t border-border bg-card/60 backdrop-blur-xs transition-colors">
      <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:pt-10 lg:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-10">
          {/* العمود الأول: الهوية والرسالة */}
          <div className="flex flex-col gap-3">
            <Link
              href="/"
              className="group flex w-fit items-center gap-2.5 transition-transform active:scale-[0.98]"
              aria-label={`${APP_NAME} — الصفحة الرئيسية`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/favicon-96x96.png"
                alt="شعار دليل الصنايعية"
                width={96}
                height={96}
                loading="lazy"
                decoding="async"
                className="size-9 sm:size-10 shrink-0 object-contain transition-transform group-hover:scale-105"
              />
              <span className="text-xl font-bold tracking-normal text-foreground">
                {APP_NAME}
              </span>
            </Link>

            <p className="text-sm leading-relaxed text-muted-foreground">
              {APP_DESCRIPTION}
            </p>

            <div className="mt-1 inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground">
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-action text-on-action">
                <ShieldCheck className="size-3.5" aria-hidden="true" />
              </span>
              <span>مراجعة وتحديث يدوي ومعتمد للبيانات</span>
            </div>

            <FooterInstallButton />
          </div>

          {/* العمود الثاني: روابط سريعة */}
          <nav aria-label="روابط سريعة" className="flex flex-col gap-3">
            <h2 className="text-sm font-bold tracking-normal text-foreground">
              روابط سريعة
            </h2>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/"
                  className="inline-flex text-muted-foreground transition-colors hover:text-foreground"
                >
                  الرئيسية
                </Link>
              </li>
              <li>
                <Link
                  href="/categories"
                  className="inline-flex text-muted-foreground transition-colors hover:text-foreground"
                >
                  تصفح التصنيفات والمهن
                </Link>
              </li>
              <li>
                <Link
                  href="/request-technician"
                  className="inline-flex text-muted-foreground transition-colors hover:text-foreground"
                >
                  اطلب فني عبر المنصة
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="inline-flex text-muted-foreground transition-colors hover:text-foreground"
                >
                  عن دليل الصنايعية
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="inline-flex text-muted-foreground transition-colors hover:text-foreground"
                >
                  سياسة الخصوصية
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="inline-flex text-muted-foreground transition-colors hover:text-foreground"
                >
                  الشروط والأحكام
                </Link>
              </li>
              <li>
                <TechnicianPortalLink
                  href={portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex text-accent font-semibold transition-colors hover:opacity-85"
                >
                  انضم كصنايعي (بوابة الصنايعية)
                </TechnicianPortalLink>
              </li>
            </ul>
          </nav>

          {/* العمود الثالث: تواصل ومعلومات الإدارة */}
          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-bold tracking-normal text-foreground">
              خدمة العملاء والإدارة
            </h2>
            <p className="text-xs text-muted-foreground">
              فريق الدعم الفني وإدارة دليل الصنايعية بالسويس جاهز للمساعدة وتلقي الاستفسارات.
            </p>

            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href={adminContact.phoneLink}
                  className="inline-flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label={`اتصال بإدارة المنصة: ${adminContact.phone}`}
                >
                  <Phone className="size-4 shrink-0 text-accent" aria-hidden="true" />
                  <span dir="ltr" className="tabular-nums font-mono font-medium">
                    {formatPhoneNumber(adminContact.phone)}
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={adminContact.whatsappLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label="تواصل واتساب مباشر مع إدارة المنصة"
                >
                  <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-lg bg-action text-on-action">
                    <WhatsAppIcon className="size-3.5" aria-hidden="true" />
                  </span>
                  <span className="font-medium">واتساب مباشر مع الإدارة</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* شريط حقوق النشر السفلي */}
        <div className="mt-8 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <p>
            © <span className="tabular-nums">{currentYear}</span> {APP_NAME} — جميع الصنايعية معتمدون
          </p>
          <p className="text-xs">
            الدليل العام المباشر لمحافظة السويس
          </p>
          <p>
            <span>تم التطوير بواسطة </span>
            <a
              href={DEVELOPER_WEBSITE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-accent transition-colors hover:underline underline-offset-4"
              aria-label={`الموقع الشخصي للمطور ${DEVELOPER_NAME} (يفتح في نافذة جديدة)`}
            >
              <span dir="ltr">{DEVELOPER_NAME}</span>
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
