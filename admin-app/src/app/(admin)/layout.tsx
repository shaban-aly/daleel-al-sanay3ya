import * as React from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { Sidebar, MobileSidebar } from "@/components/layout";
import { signOut } from "@/features/auth/actions";
import { requireAdmin } from "@/features/auth/queries";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const admin = await requireAdmin();
  const cookieStore = await cookies();
  const defaultPinned = cookieStore.get("admin_sidebar_pinned")?.value !== "false";

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      <MobileSidebar
        adminEmail={admin.email}
        adminName={admin.name}
        onSignOut={signOut}
      />
      <Sidebar
        defaultPinned={defaultPinned}
        adminEmail={admin.email}
        adminName={admin.name}
        onSignOut={signOut}
      />
      <main className="flex-1 p-4 sm:p-6 md:p-8 min-w-0">{children}</main>
    </div>
  );
}
