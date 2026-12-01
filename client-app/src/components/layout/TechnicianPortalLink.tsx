"use client";

import type { ReactNode } from "react";
import { appendAttributionParams } from "@/lib/hooks/useInAppBrowser";

export interface TechnicianPortalLinkProps {
  href: string;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
  target?: string;
  rel?: string;
}

export function TechnicianPortalLink({
  href,
  className,
  children,
  onClick,
  target,
  rel,
}: TechnicianPortalLinkProps) {
  return (
    <a
      href={href}
      target={target}
      rel={rel}
      className={className}
      onClick={(e) => {
        e.currentTarget.href = appendAttributionParams(href);
        onClick?.();
      }}
    >
      {children}
    </a>
  );
}
