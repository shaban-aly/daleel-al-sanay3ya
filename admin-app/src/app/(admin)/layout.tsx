import * as React from "react";
import { connection } from "next/server";
import { Sidebar } from "@/components/layout";
import { signOut } from "@/features/auth/actions";
import { requireAdmin } from "@/features/auth/queries";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const admin = await requireAdmin();

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      <Sidebar
        adminEmail={admin.email}
        adminName={admin.name}
        onSignOut={signOut}
      />
      <main className="flex-1 p-6 md:p-8">{children}</main>
    </div>
  );
}
