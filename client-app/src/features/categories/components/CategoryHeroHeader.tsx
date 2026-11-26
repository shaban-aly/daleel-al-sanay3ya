"use client";

import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import { getCategoryColorVar } from "@/lib/utils";
import type { Category } from "../types";
import { CategoryIcon } from "./CategoryIcon";

export interface CategoryHeroHeaderProps {
  category: Category;
  technicianCount: number;
}

export function CategoryHeroHeader({
  category,
  technicianCount,
}: CategoryHeroHeaderProps) {
  const colorVar = getCategoryColorVar(category.sort_order);

  return (
    <>
      {/* 1. مسار التنقل وزر الرجوع */}
      <nav
        aria-label="مسار التنقل"
        className="flex items-center gap-2 text-xs font-semibold text-muted-foreground"
      >
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors group"
        >
          <ArrowRight
            className="size-3.5 transition-transform group-hover:translate-x-1"
            aria-hidden="true"
          />
          <span>الرئيسية</span>
        </Link>
        <span className="text-border" aria-hidden="true">
          /
        </span>
        <Link
          href="/categories"
          className="hover:text-foreground transition-colors"
        >
          التصنيفات والمهن
        </Link>
        <span className="text-border" aria-hidden="true">
          /
        </span>
        <span className="text-foreground">{category.name}</span>
      </nav>

      {/* 2. رأس قسم التصنيف (Hero Banner) */}
      <section
        aria-label={`تخصص ${category.name}`}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-[var(--radius-card)] bg-card border border-border p-4 sm:p-6 shadow-[var(--card-shadow)]"
      >
        <div className="flex items-center gap-3.5">
          <div
            className="flex size-12 sm:size-14 shrink-0 items-center justify-center rounded-2xl shadow-2xs"
            style={{
              backgroundColor: `color-mix(in srgb, var(${colorVar}) 15%, transparent)`,
              color: `var(${colorVar})`,
            }}
          >
            <CategoryIcon
              icon={category.icon}
              slug={category.slug}
              name={category.name}
              className="size-6 sm:size-7"
              strokeWidth={2}
            />
          </div>
          <div className="text-start">
            <h1 className="text-lg sm:text-2xl font-bold text-foreground">
              {category.plural_title
                ? `${category.plural_title} في السويس`
                : `صنايعية ${category.name} في السويس`}
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              تواصل مباشرة مع أمهر الفنيين المعتمدين بالسويس
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl bg-elevated px-3.5 py-2 border border-border text-xs sm:text-sm font-semibold text-foreground self-start sm:self-auto shrink-0 shadow-2xs">
          <Users className="size-4 text-accent" aria-hidden="true" />
          <span>
            <strong dir="ltr" className="tabular-nums font-mono font-bold">
              {technicianCount}
            </strong>{" "}
            صنايعي متاح
          </span>
        </div>
      </section>
    </>
  );
}
