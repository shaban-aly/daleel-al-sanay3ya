"use client";

/**
 * Modal — واجهة موحدة تعتمد بالكامل على Radix Dialog (@/components/ui/Dialog).
 * تحذف الكود القديم اليدوي لقفل التمرير والـ Portal، وتوفر قابلية وصول WCAG كاملة.
 */

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogBody,
  DialogFooter,
  type DialogMaxWidth,
} from "./Dialog";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  /** نص وصفي نصي بحت — يُستخدم في aria-describedby */
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
  maxWidth?: DialogMaxWidth;
  /** اسم بديل للنافذة عند غياب prop title */
  ariaLabel?: string;
  /** هل تُغلق النافذة عند النقر خارجها؟ (افتراضي: true) */
  closeOnBackdropClick?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  className,
  maxWidth = "lg",
  ariaLabel,
  closeOnBackdropClick = true,
}) => {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        maxWidth={maxWidth}
        closeOnOutsideClick={closeOnBackdropClick}
        aria-label={!title ? ariaLabel : undefined}
        className={className}
      >
        {(title || description) && (
          <DialogHeader>
            {title && <DialogTitle>{title}</DialogTitle>}
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
        )}
        <DialogBody>{children}</DialogBody>
        {footer && <DialogFooter>{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
};
