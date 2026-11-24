import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import {
  Header,
  Footer,
  MobileBottomNav,
  FloatingWhatsAppButton,
  ScrollToTopButton,
} from "@/components/layout";
import { SearchModal } from "@/features/search";
import { FavoritesSync } from "@/features/favorites";
import { APP_NAME, APP_DESCRIPTION } from "@/lib/constants";
import "./globals.css";

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-cairo",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${APP_NAME} — الدليل المباشر للصنايعية والحرفيين الموثوقين بالسويس`,
    template: `%s | ${APP_NAME}`,
  },
  description: APP_DESCRIPTION,
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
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
        <Header />
        <main className="flex-1 w-full pb-20 lg:pb-0 overflow-x-clip">
          {children}
        </main>
        <Footer />
        <MobileBottomNav />
        <FloatingWhatsAppButton />
        <ScrollToTopButton />
        <SearchModal />
        <FavoritesSync />
      </body>
    </html>
  );
}
