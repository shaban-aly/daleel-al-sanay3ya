"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function useUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const createQueryString = React.useCallback(
    (updates: Record<string, string | null | undefined>) => {
      const params = new URLSearchParams(searchParams.toString());
      for (const [key, val] of Object.entries(updates)) {
        if (val === null || val === undefined || val === "") {
          params.delete(key);
        } else {
          params.set(key, val);
        }
      }
      const str = params.toString();
      return str ? `?${str}` : "";
    },
    [searchParams]
  );

  const getParam = React.useCallback(
    (key: string, defaultValue = ""): string => {
      return searchParams.get(key) ?? defaultValue;
    },
    [searchParams]
  );

  const setParam = React.useCallback(
    (key: string, value?: string | null) => {
      const qs = createQueryString({ [key]: value });
      router.replace(`${pathname}${qs}`, { scroll: false });
    },
    [createQueryString, pathname, router]
  );

  const setParams = React.useCallback(
    (updates: Record<string, string | null | undefined>) => {
      const qs = createQueryString(updates);
      router.replace(`${pathname}${qs}`, { scroll: false });
    },
    [createQueryString, pathname, router]
  );

  const openModal = React.useCallback(
    (name: string, id?: string | null) => {
      const qs = createQueryString({ modal: name, id: id ?? null });
      router.push(`${pathname}${qs}`, { scroll: false });
    },
    [createQueryString, pathname, router]
  );

  const closeModal = React.useCallback(() => {
    const qs = createQueryString({ modal: null, id: null });
    router.replace(`${pathname}${qs}`, { scroll: false });
  }, [createQueryString, pathname, router]);

  const activeModal = searchParams.get("modal");
  const activeId = searchParams.get("id");

  return {
    searchParams,
    getParam,
    setParam,
    setParams,
    openModal,
    closeModal,
    activeModal,
    activeId,
  };
}
