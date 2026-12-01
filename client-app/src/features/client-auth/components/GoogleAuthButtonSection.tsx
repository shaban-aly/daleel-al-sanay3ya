"use client";

import { useEffect, useState } from "react";
import { InAppBrowserEscapeModal } from "@/components/layout";
import { Button } from "@/components/ui";
import { useInAppBrowser } from "@/lib/hooks/useInAppBrowser";
import { useGoogleSignIn } from "../hooks/useGoogleSignIn";
import { InAppBrowserAuthNotice } from "./InAppBrowserAuthNotice";

export interface GoogleAuthButtonSectionProps {
  nextPath?: string;
  onErrorChange?: (error: string | null) => void;
}

export function GoogleAuthButtonSection({
  nextPath = "/",
  onErrorChange,
}: GoogleAuthButtonSectionProps) {
  const { isInAppBrowser, appKind } = useInAppBrowser();
  const { signInWithGoogle, isLoading, error } = useGoogleSignIn(nextPath);
  const [isEscapeOpen, setIsEscapeOpen] = useState(false);

  useEffect(() => {
    onErrorChange?.(error);
  }, [error, onErrorChange]);

  const handleGoogleClick = () => {
    if (isInAppBrowser) {
      setIsEscapeOpen(true);
      return;
    }
    void signInWithGoogle();
  };

  return (
    <div className="space-y-3">
      <InAppBrowserAuthNotice
        isInAppBrowser={isInAppBrowser}
        appKind={appKind}
        onOpenModal={() => setIsEscapeOpen(true)}
      />

      <Button
        type="button"
        variant="secondary"
        onClick={handleGoogleClick}
        isLoading={isLoading}
        loadingText="جاري التحويل..."
        className="w-full"
      >
        <svg className="size-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
          />
        </svg>
        <span>
          المتابعة بحساب <span dir="ltr">Google</span>
        </span>
      </Button>

      <InAppBrowserEscapeModal
        open={isEscapeOpen}
        onClose={() => setIsEscapeOpen(false)}
        title="افتح الصفحة في متصفح الهاتف للمتابعة بحساب Google"
        description="متصفحات التطبيقات تمنع تسجيل الدخول بحساب Google لحماية بياناتك. افتح الصفحة في متصفح هاتفك، أو استخدم البريد الإلكتروني وكلمة المرور."
        continueLabel="المتابعة بالبريد الإلكتروني هنا"
        showEmailBridgeTip
      />
    </div>
  );
}
