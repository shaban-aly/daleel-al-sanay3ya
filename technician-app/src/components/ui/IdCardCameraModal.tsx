"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Loader2, Smartphone, X } from "lucide-react";

export interface IdCardCameraModalProps {
  open: boolean;
  onClose: () => void;
  onCapture: (file: File) => void;
  onFallbackNativeCamera: (reason?: string) => void;
}

function getCameraErrorReason(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
      return "تم رفض إذن الكاميرا داخل المتصفح، تم التحويل إلى كاميرا الهاتف العادية.";
    }
    if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
      return "لم يتم العثور على كاميرا متاحة، تم التحويل إلى كاميرا الهاتف العادية.";
    }
    if (error.name === "NotReadableError" || error.name === "TrackStartError") {
      return "الكاميرا مستخدمة في تطبيق آخر، تم التحويل إلى كاميرا الهاتف العادية.";
    }
  }
  return "تعذر فتح الكاميرا داخل المتصفح، يمكنك استخدام كاميرا الهاتف العادية.";
}

export function IdCardCameraModal({
  open,
  onClose,
  onCapture,
  onFallbackNativeCamera,
}: IdCardCameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const guideFrameRef = useRef<HTMLDivElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);

  const stopTracks = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const handleClose = useCallback(() => {
    stopTracks();
    setIsReady(false);
    onClose();
  }, [stopTracks, onClose]);

  const handleFallback = useCallback(
    (reason?: string) => {
      stopTracks();
      setIsReady(false);
      onFallbackNativeCamera(reason);
    },
    [stopTracks, onFallbackNativeCamera]
  );

  useEffect(() => {
    if (!open) return;

    const isSupported =
      typeof window !== "undefined" &&
      window.isSecureContext &&
      !!navigator.mediaDevices?.getUserMedia;

    if (!isSupported) {
      onFallbackNativeCamera("المتصفح الحالي لا يدعم التصوير المباشر، تم التحويل إلى كاميرا الهاتف.");
      return;
    }

    let cancelled = false;

    async function startCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: "environment" },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        if (!cancelled) {
          stopTracks();
          setIsReady(false);
          onFallbackNativeCamera(getCameraErrorReason(err));
        }
      }
    }

    startCamera();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        handleClose();
      }
    }

    function handleVisibilityChange() {
      if (document.hidden) handleClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      stopTracks();
    };
  }, [open, stopTracks, handleClose, onFallbackNativeCamera]);

  async function handleCaptureClick() {
    const video = videoRef.current;
    const guideFrame = guideFrameRef.current;
    if (!video || !guideFrame || !video.videoWidth || !video.videoHeight || isCapturing) {
      return;
    }

    setIsCapturing(true);

    try {
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const vRect = video.getBoundingClientRect();
      const fRect = guideFrame.getBoundingClientRect();

      const scale = Math.max(vRect.width / vw, vRect.height / vh);
      const offsetX = (vRect.width - vw * scale) / 2;
      const offsetY = (vRect.height - vh * scale) / 2;

      const rawSx = (fRect.left - vRect.left - offsetX) / scale;
      const rawSy = (fRect.top - vRect.top - offsetY) / scale;
      const rawSw = fRect.width / scale;
      const rawSh = fRect.height / scale;

      const padX = rawSw * 0.04;
      const padY = rawSh * 0.04;

      const sx = Math.max(0, Math.floor(rawSx - padX));
      const sy = Math.max(0, Math.floor(rawSy - padY));
      const sw = Math.max(1, Math.min(vw, Math.ceil(rawSx + rawSw + padX)) - sx);
      const sh = Math.max(1, Math.min(vh, Math.ceil(rawSy + rawSh + padY)) - sy);

      const canvas = document.createElement("canvas");
      canvas.width = sw;
      canvas.height = sh;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        handleFallback("تعذر معالجة الصورة، يمكنك استخدام كاميرا الهاتف العادية.");
        return;
      }

      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, sw, sh);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.92)
      );

      if (!blob) {
        handleFallback("تعذر حفظ الصورة الملتقطة، يمكنك استخدام كاميرا الهاتف العادية.");
        return;
      }

      const file = new File([blob], "id-card-capture.jpg", { type: "image/jpeg" });
      stopTracks();
      setIsReady(false);
      onCapture(file);
    } finally {
      setIsCapturing(false);
    }
  }

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تصوير البطاقة الشخصية"
      className="fixed inset-0 z-50 flex h-dvh flex-col bg-black/75 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="relative flex-1 overflow-hidden">
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          onLoadedMetadata={() => setIsReady(true)}
          onCanPlay={() => setIsReady(true)}
          className="h-full w-full object-cover"
        />

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-4 px-4">
          <div
            ref={guideFrameRef}
            className="relative aspect-[1.586/1] w-[min(90vw,420px)] rounded-2xl border-2 border-accent shadow-[var(--shadow-card)]"
          >
            <span className="absolute -top-0.5 -start-0.5 size-6 rounded-ss-2xl border-t-4 border-s-4 border-action" />
            <span className="absolute -top-0.5 -end-0.5 size-6 rounded-se-2xl border-t-4 border-e-4 border-action" />
            <span className="absolute -bottom-0.5 -start-0.5 size-6 rounded-bs-2xl border-b-4 border-s-4 border-action" />
            <span className="absolute -bottom-0.5 -end-0.5 size-6 rounded-be-2xl border-b-4 border-e-4 border-action" />
          </div>

          <p className="max-w-sm rounded-xl border border-border bg-card/90 px-4 py-2 text-center text-xs font-semibold leading-relaxed text-foreground">
            ضع البطاقة الشخصية داخل الإطار وتأكد من وضوح الأرقام
          </p>
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="إغلاق الكاميرا"
          className="absolute top-4 end-4 inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border bg-card/90 text-foreground transition-colors hover:bg-card cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <X className="size-5" strokeWidth={2} aria-hidden="true" />
        </button>

        {!isReady && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 flex items-center justify-center bg-black/60 px-4"
          >
            <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card/95 px-6 py-4 text-foreground shadow-[var(--shadow-card)]">
              <Loader2
                className="size-8 animate-spin motion-reduce:animate-none text-accent"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="text-sm font-semibold">جاري تشغيل الكاميرا…</span>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col items-center gap-2.5 border-t border-border bg-card px-4 py-4">
        <button
          type="button"
          disabled={!isReady || isCapturing}
          onClick={handleCaptureClick}
          className="inline-flex min-h-12 w-full max-w-sm items-center justify-center gap-2 rounded-xl bg-action px-5 py-3 text-base font-bold text-on-action transition-opacity hover:opacity-90 active:scale-[0.99] motion-reduce:transform-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          {isCapturing ? (
            <>
              <Loader2 className="size-5 animate-spin motion-reduce:animate-none" strokeWidth={2} aria-hidden="true" />
              <span>جاري الالتقاط…</span>
            </>
          ) : (
            <>
              <Camera className="size-5" strokeWidth={2} aria-hidden="true" />
              <span>التقاط الصورة</span>
            </>
          )}
        </button>

        <button
          type="button"
          disabled={isCapturing}
          onClick={() => handleFallback()}
          className="inline-flex min-h-11 w-full max-w-sm items-center justify-center gap-2 rounded-xl border border-border bg-elevated px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-popover disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <Smartphone className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>استخدام كاميرا الهاتف العادية</span>
        </button>
      </div>
    </div>
  );
}
