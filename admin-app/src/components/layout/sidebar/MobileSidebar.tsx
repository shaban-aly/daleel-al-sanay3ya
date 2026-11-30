"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { ShieldCheck, Menu, X } from "lucide-react";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui";
import { SidebarNav } from "./SidebarNav";
import { SidebarFooter } from "./SidebarFooter";

export interface MobileSidebarProps {
  adminEmail?: string;
  adminName?: string;
  onSignOut?: () => void | Promise<void>;
}

export const MobileSidebar: React.FC<MobileSidebarProps> = ({
  adminEmail,
  adminName,
  onSignOut,
}) => {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = React.useState(false);
  const [prevPathname, setPrevPathname] = React.useState(pathname);

  // إغلاق القائمة عند الانتقال لصفحة جديدة
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setIsOpen(false);
  }

  return (
    <>
      {/* شريط علوي للموبايل */}
      <header className="sticky top-0 z-30 md:hidden flex items-center justify-between px-4 py-3 bg-elevated border-b border-border shadow-xs">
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
          onClick={() => setIsOpen(true)}
          className="p-2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl bg-card border border-border text-foreground hover:bg-popover transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          aria-label="فتح القائمة الرئيسية"
        >
          <Menu className="size-6" aria-hidden="true" />
        </button>
      </header>

      {/* القائمة المنبثقة للموبايل */}
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent
          side="start"
          hideCloseButton={true}
          className="w-72 p-4 flex flex-col justify-between"
          aria-label="القائمة الرئيسية"
        >
          {/* الجزء العلوي: الشعار وزر الإغلاق وروابط التنقل */}
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3 px-1 py-1">
              <SheetHeader className="sr-only">
                <SheetTitle>القائمة الرئيسية</SheetTitle>
              </SheetHeader>

              <div className="flex items-center gap-3 overflow-hidden">
                <div className="size-10 rounded-xl bg-accent text-on-accent flex items-center justify-center font-bold shadow-xs shrink-0">
                  <ShieldCheck className="size-6" aria-hidden="true" />
                </div>
                <div className="overflow-hidden whitespace-nowrap">
                  <p className="text-base font-bold leading-tight text-foreground truncate">
                    دليل الصنايعية
                  </p>
                  <p className="text-xs text-muted-foreground font-medium truncate">
                    لوحة الإدارة
                  </p>
                </div>
              </div>

              <SheetClose
                className="min-h-11 min-w-11 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-popover border border-transparent hover:border-border transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
                aria-label="إغلاق القائمة"
              >
                <X className="size-5" aria-hidden="true" />
              </SheetClose>
            </div>

            <SidebarNav isExpanded={true} onItemClick={() => setIsOpen(false)} />
          </div>

          {/* الجزء السفلي: ملف الأدمن وتسجيل الخروج */}
          <SidebarFooter
            isExpanded={true}
            adminEmail={adminEmail}
            adminName={adminName}
            onSignOut={onSignOut}
          />
        </SheetContent>
      </Sheet>
    </>
  );
};
