import type {
  ActivePlanSummary,
  SubscriptionPlan,
  SubscriptionRequestItem,
  TechnicianProfile,
  VisibilityCondition,
  VisibilitySummary,
} from "./types";

const MS_PER_DAY = 86_400_000;

/**
 * فحص شروط الظهور الخمسة المطابقة لـ View public_technicians بدقة
 */
export function computeVisibilityStatus(
  profile: TechnicianProfile,
  nowMs: number = Date.now()
): VisibilitySummary {
  const endMs = profile.subscription_ends_at
    ? new Date(profile.subscription_ends_at).getTime()
    : NaN;
  const hasValidSubscription = Number.isFinite(endMs) && endMs > nowMs;
  const daysRemaining = hasValidSubscription
    ? Math.max(1, Math.ceil((endMs - nowMs) / MS_PER_DAY))
    : null;
  const isExpiringSoon = daysRemaining !== null && daysRemaining <= 5;

  const isVerificationApproved = profile.verification_status === "approved";
  const isAccountActive = profile.is_active === true;
  const isCategoryActive = profile.category?.is_active === true;
  const isAreaActive = profile.area?.is_active === true;

  const verificationDetail =
    profile.verification_status === "approved"
      ? "تم اعتماد البطاقة"
      : profile.verification_status === "rejected"
      ? "تم رفض البطاقة — يلزم إعادة الرفع"
      : "جاري مراجعة صورة البطاقة";

  const subscriptionDetail = hasValidSubscription
    ? `سارٍ (متبقي ${daysRemaining} يوم)`
    : profile.subscription_ends_at
    ? "منتهي الصلاحية"
    : "غير مفعل بعد";

  const conditions: VisibilityCondition[] = [
    {
      key: "verification",
      label: "البطاقة والاعتماد",
      passed: isVerificationApproved,
      detail: verificationDetail,
    },
    {
      key: "account",
      label: "حالة الحساب",
      passed: isAccountActive,
      detail: isAccountActive ? "الحساب نشط" : "موقوف من الإدارة",
    },
    {
      key: "subscription",
      label: "صلاحية الاشتراك",
      passed: hasValidSubscription,
      detail: subscriptionDetail,
    },
    {
      key: "category",
      label: "تفعيل المهنة",
      passed: isCategoryActive,
      detail: isCategoryActive ? "المهنة مفعّلة في الدليل" : "المهنة معطلة مؤقتاً",
    },
    {
      key: "area",
      label: "تفعيل المنطقة",
      passed: isAreaActive,
      detail: isAreaActive ? "المنطقة مفعّلة في الدليل" : "المنطقة معطلة مؤقتاً",
    },
  ];

  const isPubliclyVisible = conditions.every((c) => c.passed);

  if (isPubliclyVisible) {
    return {
      isPubliclyVisible: true,
      daysRemaining,
      isExpiringSoon,
      conditions,
      headline: "ملفك ظاهر الآن للعملاء في الدليل العام",
      description: isExpiringSoon
        ? `اشتراكك سينتهي خلال ${daysRemaining} أيام. جدّد مبكراً حتى لا ينقطع ظهورك.`
        : "جميع شروط الظهور الخمسة مكتملة ويمكن للعملاء العثور عليك والتواصل معك.",
    };
  }

  if (profile.verification_status === "rejected") {
    return {
      isPubliclyVisible: false,
      daysRemaining,
      isExpiringSoon: false,
      conditions,
      headline: "حسابك غير ظاهر بسبب رفض صورة البطاقة",
      description:
        "يرجى مراجعة سبب الرفض وإعادة تصوير ورفع وجه البطاقة بشكل واضح.",
    };
  }

  if (profile.verification_status === "pending") {
    return {
      isPubliclyVisible: false,
      daysRemaining,
      isExpiringSoon: false,
      conditions,
      headline: "طلبك قيد المراجعة من الإدارة",
      description:
        "بمجرد اعتماد البطاقة ستحصل على شهر تجريبي مجاني ويظهر ملفك تلقائياً في الدليل.",
    };
  }

  if (!isAccountActive) {
    return {
      isPubliclyVisible: false,
      daysRemaining,
      isExpiringSoon: false,
      conditions,
      headline: "حسابك موقوف مؤقتاً من الإدارة",
      description:
        "تواصل مع إدارة المنصة عبر واتساب لمعرفة السبب وإعادة تفعيل الحساب.",
    };
  }

  if (!hasValidSubscription) {
    return {
      isPubliclyVisible: false,
      daysRemaining: 0,
      isExpiringSoon: false,
      conditions,
      headline: "اشتراكك منتهٍ — ملفك مخفي عن العملاء",
      description:
        "اختر باقة التجديد المناسبة وارفع إيصال التحويل لإعادة ظهور ملفك فوراً بعد المراجعة.",
      actionTab: "subscription",
      actionLabel: "تجديد الاشتراك الآن",
    };
  }

  return {
    isPubliclyVisible: false,
    daysRemaining,
    isExpiringSoon,
    conditions,
    headline: "ملفك مخفي مؤقتاً بسبب تعطيل المهنة أو المنطقة",
    description: !isAreaActive
      ? "منطقتك الحالية معطلة في الدليل. يمكنك اختيار منطقة مفعّلة من تعديل البيانات."
      : "مهنتك الحالية معطلة مؤقتاً في الدليل العام.",
    actionTab: !isAreaActive ? "profile" : undefined,
    actionLabel: !isAreaActive ? "تعديل المنطقة" : undefined,
  };
}

/**
 * توحيد شارة حالة الحساب بين الشريط الجانبي وبطاقة الظهور
 */
export function getTechnicianStatusBadge(
  profile: Pick<TechnicianProfile, "verification_status" | "is_active">,
  visibility: Pick<VisibilitySummary, "isPubliclyVisible" | "daysRemaining">
): { variant: "approved" | "pending" | "rejected" | "expired"; label: string } {
  if (profile.verification_status === "rejected") {
    return { variant: "rejected", label: "مرفوض" };
  }
  if (profile.verification_status === "pending") {
    return { variant: "pending", label: "قيد المراجعة" };
  }
  if (!profile.is_active) {
    return { variant: "rejected", label: "حساب موقوف" };
  }
  if (visibility.daysRemaining === 0) {
    return { variant: "expired", label: "منتهي الاشتراك" };
  }
  if (visibility.isPubliclyVisible) {
    return { variant: "approved", label: "حساب معتمد" };
  }
  return { variant: "pending", label: "حساب معتمد" };
}

/**
 * استنتاج ملخص الباقة أو الحالة الحالية للاشتراك من بيانات الملف وطلبات التجديد المعتمدة
 */
export function resolveCurrentPlan(
  profile: TechnicianProfile,
  visibility: VisibilitySummary,
  allRequests: SubscriptionRequestItem[],
  plans: SubscriptionPlan[],
  latestApprovedRequest: SubscriptionRequestItem | null = null
): ActivePlanSummary {
  if (profile.verification_status !== "approved") {
    return {
      planCode: null,
      label: "بانتظار اعتماد البطاقة",
      sublabel: "تبدأ التجربة المجانية فور القبول",
      isTrial: false,
    };
  }

  if (
    !profile.subscription_ends_at ||
    visibility.daysRemaining === 0 ||
    visibility.daysRemaining === null
  ) {
    return {
      planCode: null,
      label: "منتهي الاشتراك",
      sublabel: "اختر باقة للتجديد والظهور",
      isTrial: false,
    };
  }

  const endMs = Date.parse(profile.subscription_ends_at);
  const latestApproved =
    latestApprovedRequest ??
    allRequests.find((r) => r.status === "approved") ??
    null;

  if (latestApproved?.plan_code) {
    const reviewedMs = latestApproved.reviewed_at
      ? Date.parse(latestApproved.reviewed_at)
      : NaN;
    const isMisalignedWithManualExtension =
      visibility.daysRemaining > (latestApproved.requested_days ?? 0) + 35 ||
      (Number.isFinite(reviewedMs) &&
        Number.isFinite(endMs) &&
        endMs - reviewedMs >
          ((latestApproved.requested_days ?? 30) + 35) * MS_PER_DAY);

    if (isMisalignedWithManualExtension) {
      return {
        planCode: null,
        label: "اشتراك مفعّل من الإدارة",
        sublabel: null,
        isTrial: false,
      };
    }

    const plan = plans.find((p) => p.code === latestApproved.plan_code);
    return {
      planCode: latestApproved.plan_code,
      label: plan ? `باقة ${plan.name_ar}` : `باقة ${latestApproved.plan_code}`,
      sublabel: latestApproved.requested_days
        ? `${latestApproved.requested_days} يوماً`
        : null,
      isTrial: false,
    };
  }

  const createdMs = Date.parse(profile.created_at);
  const isInitialTrial =
    allRequests.length === 0 &&
    Number.isFinite(createdMs) &&
    Number.isFinite(endMs) &&
    endMs - createdMs <= 45 * MS_PER_DAY;

  if (visibility.daysRemaining <= 31 && isInitialTrial) {
    return {
      planCode: null,
      label: "فترة تجريبية مجانية",
      sublabel: "30 يوماً عند التفعيل الأول",
      isTrial: true,
    };
  }

  return {
    planCode: null,
    label: "اشتراك مفعّل من الإدارة",
    sublabel: null,
    isTrial: false,
  };
}
