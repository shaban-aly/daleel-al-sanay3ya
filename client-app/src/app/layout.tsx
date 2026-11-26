import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import {
  Header,
  Footer,
  MobileBottomNav,
  FloatingWhatsAppButton,
  ScrollToTopButton,
  InstallPromptBanner,
} from "@/components/layout";
import { ClientSessionProvider } from "@/features/client-auth";
import { SearchModal } from "@/features/search";
import { FavoritesSync } from "@/features/favorites";
import {
  APP_NAME,
  APP_DESCRIPTION,
  DEFAULT_OG_IMAGE,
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7ff" },
    { media: "(prefers-color-scheme: dark)", color: "#10131f" },
  ],
};

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${APP_NAME} — الدليل المباشر للصنايعية والحرفيين الموثوقين بالسويس`,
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
        width: 512,
        height: 512,
        alt: APP_NAME,
      },
    ],
  },
  twitter: {
    card: "summary",
  },
  appleWebApp: {
    capable: true,
    title: APP_NAME,
    statusBarStyle: "default",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${cairo.variable} ${cairo.className} h-full antialiased overflow-x-clip`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('theme');if(t==='dark'){document.documentElement.classList.add('dark')}else{document.documentElement.classList.remove('dark')}}catch(e){}`,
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
          <FloatingWhatsAppButton />
          <ScrollToTopButton />
          <SearchModal />
          <FavoritesSync />
        </ClientSessionProvider>
      </body>
    </html>
  );
}
