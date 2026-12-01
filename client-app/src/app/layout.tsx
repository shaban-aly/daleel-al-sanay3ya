import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Cairo } from "next/font/google";
import {
  Header,
  Footer,
  MobileBottomNav,
  FloatingWhatsAppButton,
  ScrollToTopButton,
  InstallPromptBanner,
  AttributionCapture,
} from "@/components/layout";
import { ClientSessionProvider } from "@/features/client-auth";
import { SearchModal } from "@/features/search";
import { FavoritesSync } from "@/features/favorites";
import {
  APP_NAME,
  APP_DESCRIPTION,
  DEFAULT_OG_IMAGE,
  DEFAULT_OG_IMAGE_WIDTH,
  DEFAULT_OG_IMAGE_HEIGHT,
  getAdminContact,
  getSiteUrl,
} from "@/lib/constants";
import { getPublicAppSettings } from "@/lib/settings";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-cairo",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#10131f",
};

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${APP_NAME} — الدليل المباشر للصنايعية والحرفيين المعتمدين بالسويس`,
    template: `%s | ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    locale: "ar_EG",
    type: "website",
    siteName: APP_NAME,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: DEFAULT_OG_IMAGE_WIDTH,
        height: DEFAULT_OG_IMAGE_HEIGHT,
        alt: APP_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${APP_NAME} — الدليل المباشر للصنايعية والحرفيين المعتمدين بالسويس`,
    description: APP_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
  appleWebApp: {
    capable: true,
    title: APP_NAME,
    statusBarStyle: "default",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  const publicSettings = await getPublicAppSettings();
  const adminContact = getAdminContact({
    phone: publicSettings.admin_phone,
    whatsapp: publicSettings.admin_whatsapp,
  });

  return (
    <html
      lang="ar"
      dir="rtl"
      className={`dark ${cairo.variable} ${cairo.className} h-full antialiased overflow-x-clip`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var vk='daleel_client_storage_v';var cv='2026_12_v1';if(localStorage.getItem(vk)!==cv){localStorage.clear();try{sessionStorage.clear()}catch(se){}localStorage.setItem(vk,cv)}var t=localStorage.getItem('theme');var d=t!=='light';document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';var c=d?'#10131f':'#f5f7ff';var m=document.querySelectorAll('meta[name="theme-color"]');if(m.length){m.forEach(function(el){el.setAttribute('content',c)})}else{var n=document.createElement('meta');n.name='theme-color';n.content=c;document.head.appendChild(n)}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground transition-colors duration-150 overflow-x-clip">
        <ClientSessionProvider>
          <InstallPromptBanner />
          <Header />
          <main className="flex-1 w-full overflow-x-clip">
            {children}
          </main>
          <Footer />
          <MobileBottomNav />
          <FloatingWhatsAppButton whatsappLink={adminContact.whatsappLink} />
          <ScrollToTopButton />
          <SearchModal />
          <FavoritesSync />
          <AttributionCapture />
        </ClientSessionProvider>
        {gaMeasurementId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`}
              strategy="afterInteractive"
            />
            <Script id="ga4-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(gaMeasurementId)},{anonymize_ip:true});`}
            </Script>
          </>
        ) : null}
        <Script id="fb-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','1949645512417282');fbq('track','PageView');`}
        </Script>
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            height={1}
            width={1}
            alt=""
            style={{ display: "none" }}
            src="https://www.facebook.com/tr?id=1949645512417282&ev=PageView&noscript=1"
          />
        </noscript>
      </body>
    </html>
  );
}
