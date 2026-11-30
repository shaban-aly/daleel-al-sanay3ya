import { formatAdminDate, normalizeDigits } from "@/lib/utils";
import type {
  PreferredTimeOption,
  ServiceRequestItem,
  ServiceRequestStatus,
  ServiceRequestTabType,
} from "../types";

export const REQUEST_STATUS_META: Record<
  ServiceRequestStatus,
  { label: string; badgeClass: string }
> = {
  new: {
    label: "جديد",
    badgeClass: "bg-warning text-on-warning",
  },
  in_progress: {
    label: "قيد المتابعة",
    badgeClass: "bg-accent text-on-accent",
  },
  completed: {
    label: "مكتمل",
    badgeClass: "bg-action text-on-action",
  },
  cancelled: {
    label: "ملغي",
    badgeClass:
      "bg-elevated text-muted-foreground border border-border-strong",
  },
};

export const PREFERRED_TIME_LABELS: Record<PreferredTimeOption, string> = {
  today: "اليوم",
  tomorrow: "غداً",
  asap: "في أقرب وقت",
};

export function formatRequestDate(dateStr: string): string {
  return formatAdminDate(dateStr);
}

export function getRequestSpecialtyDisplay(
  req: Pick<ServiceRequestItem, "category_name" | "custom_category">
): { label: string; isCustom: boolean } {
  const custom = req.custom_category?.trim();
  const category = req.category_name?.trim();

  if (custom) {
    return {
      label: custom,
      isCustom: true,
    };
  }

  if (category) {
    return {
      label: category,
      isCustom: false,
    };
  }

  return {
    label: "غير محدد",
    isCustom: false,
  };
}

export function buildClientRequestWhatsAppMessage(
  req: Pick<
    ServiceRequestItem,
    "client_name" | "reference_code" | "category_name" | "custom_category"
  >
): string {
  const specialty = getRequestSpecialtyDisplay(req);
  return `مرحباً ${req.client_name}، بخصوص طلبك رقم ${req.reference_code} (${specialty.label}) في دليل الصنايعية: `;
}

export function filterServiceRequests(
  requests: ServiceRequestItem[],
  activeTab: ServiceRequestTabType,
  searchQuery: string
): ServiceRequestItem[] {
  const q = normalizeDigits(searchQuery).toLowerCase().trim();
  return requests.filter((req) => {
    if (activeTab !== "all" && req.status !== activeTab) return false;
    if (!q) return true;
    return (
      normalizeDigits(req.reference_code).toLowerCase().includes(q) ||
      normalizeDigits(req.client_name).toLowerCase().includes(q) ||
      normalizeDigits(req.client_phone).toLowerCase().includes(q) ||
      normalizeDigits(req.category_name ?? "").toLowerCase().includes(q) ||
      normalizeDigits(req.custom_category ?? "").toLowerCase().includes(q) ||
      normalizeDigits(req.area_name ?? "").toLowerCase().includes(q) ||
      normalizeDigits(req.description ?? "").toLowerCase().includes(q)
    );
  });
}
