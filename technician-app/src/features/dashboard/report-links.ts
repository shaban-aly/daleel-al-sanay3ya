import { formatEgyptianWhatsAppUrl } from "@/lib/utils";

export interface ReviewReportWhatsAppParams {
  adminPhone: string;
  technicianName: string;
  technicianId: string;
  reviewId: string;
  rating: number;
  clientAppUrl: string;
}

/**
 * بناء رابط واتساب لإبلاغ الإدارة عن تقييم محدد
 */
export function buildReviewReportWhatsAppUrl(
  params: ReviewReportWhatsAppParams
): string {
  const profileUrl = `${params.clientAppUrl.replace(/\/+$/, "")}/technicians/${params.technicianId}`;
  const message = [
    "السلام عليكم، أرغب في الإبلاغ عن تقييم لمراجعته:",
    `اسم الصنايعي: ${params.technicianName}`,
    `معرف الصنايعي: ${params.technicianId}`,
    `معرف التقييم: ${params.reviewId}`,
    `التقييم: ${params.rating} من 5`,
    `رابط الصفحة: ${profileUrl}`,
  ].join("\n");

  return formatEgyptianWhatsAppUrl(params.adminPhone, message);
}
