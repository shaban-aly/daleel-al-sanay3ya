import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Cairo } from "next/font/google";
import {
  AttributionCapture,
  Header,
  Footer,
  InstallPromptBanner,
  TabNavigationProvider,
} from "@/components/layout";
import {
  APP_NAME,
  APP_DESCRIPTION,
  APP_TAGLINE,
  getSiteUrl,
} from "@/lib/constants";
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
    default: `${APP_NAME} — ${APP_TAGLINE}`,
    template: `%s | ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
  robots: { index: false, follow: false },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    title: "بوابة الصنايعية",
    statusBarStyle: "default",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();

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
            __html: `try{var vk='daleel_tech_storage_v';var cv='2026_12_v1';if(localStorage.getItem(vk)!==cv){localStorage.clear();try{sessionStorage.clear()}catch(se){}localStorage.setItem(vk,cv)}var t=localStorage.getItem('theme');var d=t!=='light';document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';var c=d?'#10131f':'#f5f7ff';var m=document.querySelectorAll('meta[name="theme-color"]');if(m.length){m.forEach(function(el){el.setAttribute('content',c)})}else{var n=document.createElement('meta');n.name='theme-color';n.content=c;document.head.appendChild(n)}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground transition-colors duration-150 motion-reduce:transition-none overflow-x-clip">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:rounded-xl focus:bg-accent focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-on-accent focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
        >
          تخطي إلى المحتوى
        </a>
        <TabNavigationProvider>
          <AttributionCapture />
          <InstallPromptBanner />
          <Header />
          <main
            id="main-content"
            className="flex-1 w-full flex flex-col overflow-x-clip"
          >
            {children}
          </main>
          <Footer />
        </TabNavigationProvider>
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
      </body>
    </html>
  );
}
