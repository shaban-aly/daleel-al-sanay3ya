import { formatEgyptianWhatsAppUrl, formatTelUrl } from "@/lib/utils";

export interface TechnicianContactLinks {
  telLink: string;
  waLink: string;
}

/**
 * بناء روابط الاتصال والواتساب المباشر للصنايعي برسالة ترحيب موحدة
 */
export function buildTechnicianContactLinks(
  phone: string,
  whatsapp: string,
  name: string
): TechnicianContactLinks {
  const cleanName = name.trim();
  const greeting = cleanName ? `يا أستاذ: ${cleanName}` : "يا أستاذ";
  const waMessage = `السلام عليكم ${greeting}، شفت رقمك على دليل الصنايعية ومحتاج استفسر عن شغل.`;

  return {
    telLink: formatTelUrl(phone),
    waLink: formatEgyptianWhatsAppUrl(whatsapp, waMessage),
  };
}
