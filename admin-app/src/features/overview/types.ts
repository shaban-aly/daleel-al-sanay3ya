export type OverviewVerificationStatus = "pending" | "approved" | "rejected";

export type OverviewReviewStatus = "published" | "hidden";

export interface OverviewMetrics {
  pendingVerifications: number;
  pendingReceipts: number;
  activeTechnicians: number;
  expiredSubscriptions: number;
  expiringSoonCount: number;
  expiringSoonDays: number;
  newMessages: number;
  newServiceRequests: number;
  totalClients: number;
  publishedReviews: number;
  totalViews30d: number;
  totalContactClicks30d: number;
}

export interface OverviewRecentTechnician {
  id: string;
  fullName: string;
  fullAvatarUrl: string | null;
  categoryName: string;
  areaName: string;
  verificationStatus: OverviewVerificationStatus;
  isVerified: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface OverviewRecentReview {
  id: string;
  technicianId: string;
  technicianName: string;
  rating: number;
  comment: string | null;
  status: OverviewReviewStatus;
  reviewerName: string;
  createdAt: string;
}

export interface OverviewTopEngagedTechnician {
  id: string;
  fullName: string;
  fullAvatarUrl: string | null;
  categoryName: string;
  areaName: string;
  isVerified: boolean;
  isActive: boolean;
  verificationStatus: OverviewVerificationStatus;
  views30d: number;
  contactClicks30d: number;
}

export interface OverviewFeeds {
  recentTechnicians: OverviewRecentTechnician[];
  recentReviews: OverviewRecentReview[];
  topEngagedTechnicians: OverviewTopEngagedTechnician[];
}
