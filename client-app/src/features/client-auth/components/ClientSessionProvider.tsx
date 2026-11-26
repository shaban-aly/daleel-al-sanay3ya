"use client";

import type { ReactNode } from "react";
import {
  ClientSessionContext,
  useProvideClientSession,
} from "../hooks/useClientSession";

export function ClientSessionProvider({ children }: { children: ReactNode }) {
  const value = useProvideClientSession();

  return (
    <ClientSessionContext.Provider value={value}>
      {children}
    </ClientSessionContext.Provider>
  );
}
