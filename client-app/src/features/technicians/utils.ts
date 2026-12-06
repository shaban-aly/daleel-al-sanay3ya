import { formatEgyptianWhatsAppUrl, formatTelUrl } from "@/lib/utils";

export interface TechnicianContactLinks {
  telLink: string;
  waLink: string;
}

export interface BuildTechnicianContactLinksOptions {
  isOverridden?: boolean;
  categoryName?: string | null;
  areaName?: string | null;
}

/**
 * بناء روابط الاتصال والواتساب للصنايعي برسالة ترحيب مناسبة أو سياقية عند تفعيل تواصل خدمة العملاء
 */
export function buildTechnicianContactLinks(
  phone: string,
  whatsapp: string,
  name: string,
  options?: BuildTechnicianContactLinksOptions
): TechnicianContactLinks {
  const cleanName = name.trim();
  let waMessage: string;

  if (options?.isOverridden === true) {
    const contextPart = [options.categoryName?.trim(), options.areaName?.trim()]
      .filter((part): part is string => Boolean(part))
      .join(" — ");
    waMessage = `السلام عليكم، أستفسر عن ${cleanName ? `الفني: ${cleanName}` : "فني"}${contextPart ? ` (${contextPart})` : ""} عبر دليل الصنايعية.`;
  } else {
    const greeting = cleanName ? `يا أستاذ: ${cleanName}` : "يا أستاذ";
    waMessage = `السلام عليكم ${greeting}، شفت رقمك على دليل الصنايعية ومحتاج استفسر عن شغل.`;
  }

  return {
    telLink: formatTelUrl(phone),
    waLink: formatEgyptianWhatsAppUrl(whatsapp, waMessage),
  };
}
