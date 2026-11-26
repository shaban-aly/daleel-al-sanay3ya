import { ShieldCheck, Lock, EyeOff } from "lucide-react";

/**
 * إشعار خصوصية ثابت أعلى مكون رفع البطاقة لطمأنة الصنايعي
 */
export function IdCardPrivacyNotice() {
  return (
    <div
      role="note"
      className="rounded-xl border border-accent/30 bg-accent/10 p-3.5 text-start space-y-2"
    >
      <div className="flex items-center gap-2 text-sm font-bold text-foreground">
        <ShieldCheck className="size-4 shrink-0 text-accent-text" strokeWidth={2} aria-hidden="true" />
        <span>خصوصية بطاقتك الشخصية مضمونة</span>
      </div>

      <ul className="space-y-1.5 text-xs text-muted-foreground leading-relaxed">
        <li className="flex items-start gap-2">
          <EyeOff className="size-3.5 shrink-0 mt-0.5 text-accent-text" strokeWidth={2} aria-hidden="true" />
          <span>صورة البطاقة لا تظهر للعملاء أو الزوار نهائياً في الدليل العام.</span>
        </li>
        <li className="flex items-start gap-2">
          <Lock className="size-3.5 shrink-0 mt-0.5 text-accent-text" strokeWidth={2} aria-hidden="true" />
          <span>تُحفظ في مخزن خاص مشفّر ولا يطلع عليها سوى إدارة التوثيق للمراجعة فقط.</span>
        </li>
        <li className="flex items-start gap-2">
          <ShieldCheck className="size-3.5 shrink-0 mt-0.5 text-accent-text" strokeWidth={2} aria-hidden="true" />
          <span>بعد اعتماد الحساب تُقفل بيانات الهوية والبطاقة لحماية حسابك.</span>
        </li>
      </ul>
    </div>
  );
}
