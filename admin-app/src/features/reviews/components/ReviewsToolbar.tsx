"use client";

import * as React from "react";
import { Search, Star, CheckCircle2, EyeOff, MessageSquare } from "lucide-react";
import {
  Input,
  Tabs,
  TabsList,
  TabsTrigger,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui";
import type {
  ReviewRatingFilter,
  ReviewStatusFilter,
  ReviewsStats,
} from "../types";

const TAB_CONFIG: {
  id: ReviewStatusFilter;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "all", label: "الكل", icon: MessageSquare },
  { id: "published", label: "منشور", icon: CheckCircle2 },
  { id: "hidden", label: "مخفي", icon: EyeOff },
];

export interface ReviewsToolbarProps {
  activeStatus: ReviewStatusFilter;
  onStatusChange: (status: ReviewStatusFilter) => void;
  stats: ReviewsStats;
  ratingFilter: ReviewRatingFilter;
  onRatingChange: (rating: ReviewRatingFilter) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

export const ReviewsToolbar: React.FC<ReviewsToolbarProps> = ({
  activeStatus,
  onStatusChange,
  stats,
  ratingFilter,
  onRatingChange,
  searchQuery,
  onSearchChange,
}) => {
  const counts: Record<ReviewStatusFilter, number> = {
    all: stats.total,
    published: stats.published,
    hidden: stats.hidden,
  };

  return (
    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
      <Tabs
        value={activeStatus}
        onValueChange={(val) => onStatusChange(val as ReviewStatusFilter)}
      >
        <TabsList className="overflow-x-auto max-w-full justify-start">
          {TAB_CONFIG.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeStatus === tab.id;
            return (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className="flex items-center gap-2 text-xs font-bold"
              >
                <Icon className="size-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                    isActive
                      ? "bg-on-accent/20 text-on-accent"
                      : "bg-card text-foreground border border-border"
                  }`}
                >
                  <span dir="ltr" className="tabular-nums">
                    {counts[tab.id]}
                  </span>
                </span>
              </TabsTrigger>
            );
          })}
        </TabsList>
      </Tabs>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="w-full sm:w-44">
          <Select
            value={ratingFilter}
            onValueChange={(val) => onRatingChange(val as ReviewRatingFilter)}
          >
            <SelectTrigger
              aria-label="تصفية حسب التقييم بالنجوم"
              className="min-h-11 text-xs"
            >
              <div className="flex items-center gap-1.5">
                <Star className="size-3.5 text-warning shrink-0" aria-hidden="true" />
                <SelectValue placeholder="كل النجوم" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">كل التقييمات</SelectItem>
              <SelectItem value="5">5 نجوم</SelectItem>
              <SelectItem value="4">4 نجوم</SelectItem>
              <SelectItem value="3">3 نجوم</SelectItem>
              <SelectItem value="2">نجمتان</SelectItem>
              <SelectItem value="1">نجمة واحدة</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="w-full sm:w-72">
          <Input
            icon={<Search className="size-4" />}
            aria-label="البحث في التقييمات"
            placeholder="بحث بالعميل أو الصنايعي أو التعليق…"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="text-base md:text-xs min-h-11"
          />
        </div>
      </div>
    </div>
  );
};
