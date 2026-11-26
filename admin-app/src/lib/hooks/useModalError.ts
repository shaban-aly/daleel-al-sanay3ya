"use client";

import * as React from "react";

/**
 * إدارة رسالة الخطأ المرتبطة بجلسة النافذة المنبثقة النشطة فقط
 */
export function useModalError(
  activeModal: string | null,
  activeId: string | null
) {
  const currentModalKey = `${activeModal ?? ""}:${activeId ?? ""}`;
  const [modalErrorState, setModalErrorState] = React.useState<{
    key: string;
    message: string;
  } | null>(null);

  const modalError =
    modalErrorState && modalErrorState.key === currentModalKey
      ? modalErrorState.message
      : null;

  const setModalError = React.useCallback(
    (message: string | null) => {
      setModalErrorState(message ? { key: currentModalKey, message } : null);
    },
    [currentModalKey]
  );

  return { modalError, setModalError };
}
