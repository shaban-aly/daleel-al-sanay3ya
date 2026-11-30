"use client";

import { Camera, ImagePlus } from "lucide-react";
import { Modal } from "./Modal";

export interface ImageSourceModalProps {
  open: boolean;
  onClose: () => void;
  onSelectCamera: () => void;
  onSelectDevice: () => void;
  title?: string;
  description?: string;
}

export function ImageSourceModal({
  open,
  onClose,
  onSelectCamera,
  onSelectDevice,
  title = "اختيار مصدر الصورة",
  description = "اختر التصوير بالكاميرا مباشرة أو رفع صورة موجودة على جهازك.",
}: ImageSourceModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
    >
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => {
            onClose();
            onSelectCamera();
          }}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl bg-action px-4 py-3 text-sm font-bold text-on-action transition-opacity hover:opacity-90 active:scale-[0.99] motion-reduce:transform-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <Camera className="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>التقاط صورة بالكاميرا</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onClose();
            onSelectDevice();
          }}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-muted/15 px-4 py-3 text-sm font-bold text-foreground transition-colors hover:bg-muted/20 active:scale-[0.99] motion-reduce:transform-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <ImagePlus className="size-5 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>رفع صورة من الجهاز</span>
        </button>
      </div>
    </Modal>
  );
}
