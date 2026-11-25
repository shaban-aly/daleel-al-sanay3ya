"use client";

import { LogOut } from "lucide-react";
import { Button, type ButtonVariant } from "@/components/ui";
import { cn } from "@/lib/utils";
import { useClientSignOut } from "../hooks/useClientSignOut";

export interface ClientSignOutButtonProps {
  variant?: ButtonVariant;
  className?: string;
  fullWidth?: boolean;
  label?: string;
  showIcon?: boolean;
}

export function ClientSignOutButton({
  variant = "secondary",
  className,
  fullWidth = false,
  label = "تسجيل الخروج",
  showIcon = true,
}: ClientSignOutButtonProps) {
  const { signOut, isLoading } = useClientSignOut();

  return (
    <Button
      type="button"
      variant={variant}
      onClick={signOut}
      isLoading={isLoading}
      loadingText="جاري الخروج..."
      icon={showIcon ? <LogOut className="size-4" /> : undefined}
      className={cn(fullWidth && "w-full", className)}
    >
      {label}
    </Button>
  );
}
