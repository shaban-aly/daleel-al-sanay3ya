"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Receipt,
  Layers,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { cn } from "@/lib/utils";
import { signOut } from "@/features/auth/actions";

export interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const navItems: NavItem[] = [
  {
    label: "الرئيسية",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    label: "الصنايعية والتوثيق",
    href: "/technicians",
    icon: Users,
  },
  {
    label: "الاشتراكات والإيصالات",
    href: "/subscriptions",
    icon: Receipt,
  },
  {
    label: "المهن والمناطق",
    href: "/taxonomy",
    icon: Layers,
  },
];

export interface SidebarProps {
  adminEmail?: string;
  adminName?: string;
  onSignOut?: () => void | Promise<void>;
}

export const Sidebar: React.FC<SidebarProps> = ({
  adminEmail = "",
  adminName = "مدير النظام",
  onSignOut,
}) => {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [prevPathname, setPrevPathname] = React.useState(pathname);
  const [isLoggingOut, startTransition] = React.useTransition();

  // إغلاق القائمة الجانبية في الموبايل عند تغيير المسار (نمط React 19 الموصى به)
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMobileOpen(false);
  }

  const handleSignOut = () => {
    startTransition(async () => {
      if (onSignOut) {
        await onSignOut();
      } else {
        await signOut();
      }
    });
  };

  // إغلاق المودال بـ ESC وقفل السكرول
  React.useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  const isItemActive = (href: string) => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname.startsWith(href);
  };

  const navContent = (
    <div className="flex flex-col justify-between h-full">
      {/* الجزء العلوي: الشعار وروابط التنقل */}
      <div className="space-y-6">
        {/* الشعار واسم اللوحة */}
        <div className="flex items-center gap-3 px-2 py-1">
          <div className="size-10 rounded-xl bg-accent text-on-accent flex items-center justify-center font-bold shadow-xs shrink-0">
            <ShieldCheck className="size-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-bold leading-tight text-foreground">
              دليل الصنايعية
            </h1>
            <p className="text-xs text-muted-foreground font-medium">لوحة الإدارة</p>
          </div>
        </div>

        {/* قائمة الروابط */}
        <nav className="space-y-1.5" aria-label="روابط لوحة الإدارة">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
                  active
                    ? "bg-accent text-on-accent shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-popover"
                )}
              >
                <Icon className="size-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* الجزء السفلي: المظهر، بيانات الأدمن، وزر الخروج */}
      <div className="pt-6 border-t border-border space-y-4">
        {/* زر تبديل الثيم */}
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-semibold text-muted-foreground">
            المظهر
          </span>
          <ThemeToggle />
        </div>

        {/* كارت معلومات الأدمن */}
        <div className="p-3 rounded-xl bg-card border border-border text-start space-y-1">
          <p className="text-sm font-bold text-foreground truncate">{adminName}</p>
          <p
            className="text-xs text-muted-foreground truncate"
            dir="ltr"
            title={adminEmail}
          >
            {adminEmail}
          </p>
        </div>

        {/* زر تسجيل الخروج */}
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isLoggingOut}
          aria-busy={isLoggingOut}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-danger hover:bg-popover border border-transparent hover:border-border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <LogOut className="size-4 shrink-0" aria-hidden="true" />
          <span>{isLoggingOut ? "جاري الخروج…" : "تسجيل الخروج"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* 1. القائمة الجانبية الثابتة للشاشات الكبيرة (Desktop) */}
      <aside className="w-64 bg-elevated border-e border-border min-h-screen p-4 flex-col justify-between hidden md:flex shrink-0">
        {navContent}
      </aside>

      {/* 2. شريط علوي للموبايل (Mobile Topbar) مع زر القائمة */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-elevated border-b border-border shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-lg bg-accent text-on-accent flex items-center justify-center font-bold shrink-0">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </div>
          <span className="text-base font-bold text-foreground">
            لوحة الإدارة
          </span>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="p-2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl bg-card border border-border text-foreground hover:bg-popover transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          aria-label="فتح القائمة الرئيسية"
        >
          <Menu className="size-6" aria-hidden="true" />
        </button>
      </header>

      {/* 3. القائمة المنبثقة للموبايل (Drawer) */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="القائمة الرئيسية"
          className="fixed inset-0 z-50 md:hidden flex justify-start"
        >
          {/* الخلفية المعتمة */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />

          {/* درج القائمة المنزلق من اليمين (RTL) */}
          <div className="relative w-72 bg-elevated border-e border-border min-h-full p-4 flex flex-col justify-between z-10 shadow-2xl overflow-y-auto overscroll-contain">
            <div className="flex items-center justify-between pb-4 border-b border-border mb-4">
              <span className="text-base font-bold text-foreground">
                القائمة الرئيسية
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-popover transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                aria-label="إغلاق القائمة"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 flex flex-col justify-between">
              {navContent}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
