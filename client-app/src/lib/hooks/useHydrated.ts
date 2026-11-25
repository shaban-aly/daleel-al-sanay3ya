"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};
const getClientTrue = () => true;
const getServerFalse = () => false;

/**
 * التحقق الآمن من اكتمال الترطيب على المتصفح دون setState داخل useEffect
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(emptySubscribe, getClientTrue, getServerFalse);
}
