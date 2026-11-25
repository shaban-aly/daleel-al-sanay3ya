"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type TouchEvent as ReactTouchEvent } from "react";
import { createPortal } from "react-dom";
import { Minus, Plus, RotateCcw, X } from "lucide-react";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";
import { useFocusTrap } from "@/lib/hooks/useFocusTrap";
import { useHydrated } from "@/lib/hooks/useHydrated";

export interface ImageViewerProps {
  src: string | null;
  alt?: string;
  title?: string;
  open: boolean;
  onClose: () => void;
}

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;

/**
 * عارض وتكبير الصور ملء الشاشة مع دعم اللمس والتكبير والسحب
 */
export function ImageViewer({ src, alt = "صورة الصنايعي", title, open, onClose }: ImageViewerProps) {
  const mounted = useHydrated();
  if (!open || !src || !mounted) return null;

  return <ImageViewerContent key={src} src={src} alt={alt} title={title} onClose={onClose} />;
}

interface ImageViewerContentProps {
  src: string;
  alt: string;
  title?: string;
  onClose: () => void;
}

function ImageViewerContent({ src, alt, title, onClose }: ImageViewerContentProps) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isTransitioning, setIsTransitioning] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  const handleClose = useCallback(() => { onCloseRef.current(); }, []);

  useBodyScrollLock(true);
  useFocusTrap(dialogRef, true, { onClose: handleClose });

  const lastTapRef = useRef<number>(0);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef<number>(1);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const posRef = useRef({ x: 0, y: 0 });
  const scaleRef = useRef(1);

  useEffect(() => {
    posRef.current = position;
    scaleRef.current = scale;
  }, [position, scale]);

  const handleZoomIn = useCallback(() => {
    setIsTransitioning(true);
    setScale((prev) => Math.min(prev + 0.5, MAX_SCALE));
  }, []);

  const handleZoomOut = useCallback(() => {
    setIsTransitioning(true);
    setScale((prev) => {
      const next = Math.max(prev - 0.5, MIN_SCALE);
      if (next === MIN_SCALE) setPosition({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const handleReset = useCallback(() => {
    setIsTransitioning(true);
    setScale(1);
    setPosition({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "+" || e.key === "=") handleZoomIn();
      else if (e.key === "-") handleZoomOut();
      else if (e.key === "0") handleReset();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleZoomIn, handleZoomOut, handleReset]);

  const getDistance = (t1: React.Touch, t2: React.Touch) =>
    Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);

  const handleTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      setIsTransitioning(false);
      pinchStartDistRef.current = getDistance(e.touches[0], e.touches[1]);
      pinchStartScaleRef.current = scaleRef.current;
      dragStartRef.current = null;
    } else if (e.touches.length === 1) {
      const touch = e.touches[0];
      const now = Date.now();
      if (now - lastTapRef.current < 300) {
        lastTapRef.current = 0;
        setIsTransitioning(true);
        if (scaleRef.current > 1) {
          setScale(1);
          setPosition({ x: 0, y: 0 });
        } else {
          setScale(DOUBLE_TAP_SCALE);
          const rect = e.currentTarget.getBoundingClientRect();
          setPosition({
            x: (rect.width / 2 - touch.clientX) * 0.6,
            y: (rect.height / 2 - touch.clientY) * 0.6,
          });
        }
        return;
      }
      lastTapRef.current = now;
      if (scaleRef.current > 1) {
        setIsTransitioning(false);
        dragStartRef.current = { x: touch.clientX - posRef.current.x, y: touch.clientY - posRef.current.y };
      } else {
        dragStartRef.current = { x: touch.clientX, y: touch.clientY };
      }
    }
  };

  const handleTouchMove = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartDistRef.current !== null) {
      if (e.cancelable) e.preventDefault();
      const currentDist = getDistance(e.touches[0], e.touches[1]);
      const factor = currentDist / pinchStartDistRef.current;
      const newScale = Math.min(Math.max(pinchStartScaleRef.current * factor, MIN_SCALE), MAX_SCALE);
      setScale(newScale);
      if (newScale <= 1.05) setPosition({ x: 0, y: 0 });
    } else if (e.touches.length === 1 && dragStartRef.current) {
      const touch = e.touches[0];
      if (scaleRef.current > 1) {
        const maxOffsetX = (window.innerWidth * (scaleRef.current - 1)) / 2;
        const maxOffsetY = (window.innerHeight * (scaleRef.current - 1)) / 2;
        setPosition({
          x: Math.min(Math.max(touch.clientX - dragStartRef.current.x, -maxOffsetX), maxOffsetX),
          y: Math.min(Math.max(touch.clientY - dragStartRef.current.y, -maxOffsetY), maxOffsetY),
        });
      } else {
        const deltaY = touch.clientY - dragStartRef.current.y;
        if (Math.abs(deltaY) > 10) setPosition({ x: 0, y: deltaY * 0.5 });
        if (Math.abs(deltaY) > 120) {
          onClose();
          dragStartRef.current = null;
        }
      }
    }
  };

  const handleTouchEnd = () => {
    pinchStartDistRef.current = null;
    dragStartRef.current = null;
    if (scaleRef.current <= 1) {
      setIsTransitioning(true);
      setScale(1);
      setPosition({ x: 0, y: 0 });
    }
  };

  const handleMouseDown = (e: ReactMouseEvent) => {
    if (scale > 1) {
      setIsTransitioning(false);
      dragStartRef.current = { x: e.clientX - position.x, y: e.clientY - position.y };
    }
  };

  const handleMouseMove = (e: ReactMouseEvent) => {
    if (dragStartRef.current && scale > 1) {
      const maxOffsetX = (window.innerWidth * (scale - 1)) / 2;
      const maxOffsetY = (window.innerHeight * (scale - 1)) / 2;
      setPosition({
        x: Math.min(Math.max(e.clientX - dragStartRef.current.x, -maxOffsetX), maxOffsetX),
        y: Math.min(Math.max(e.clientY - dragStartRef.current.y, -maxOffsetY), maxOffsetY),
      });
    }
  };

  const btnBase = "flex items-center justify-center rounded-lg border border-border bg-elevated text-foreground transition-all hover:border-accent hover:bg-card active:scale-95 cursor-pointer";

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={title || alt || "معاينة الصورة"}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex flex-col bg-black/75 backdrop-blur-sm select-none touch-none focus:outline-none"
    >
      <div className="relative z-20 flex items-center justify-between border-b border-border-strong bg-popover/90 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={handleClose}
            aria-label="إغلاق العارض"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-elevated text-foreground transition-all hover:border-accent hover:bg-card active:scale-95 cursor-pointer"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
          {title && <h2 className="truncate text-sm sm:text-base font-bold text-foreground">{title}</h2>}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={scale <= MIN_SCALE}
            title="تصغير (-)"
            aria-label="تصغير"
            className={`h-11 w-11 disabled:opacity-30 disabled:pointer-events-none ${btnBase}`}
          >
            <Minus className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            title="إعادة الحجم الافتراضي"
            aria-label="إعادة الحجم الافتراضي"
            className={`h-11 min-w-12 px-2 text-xs font-bold ${btnBase}`}
          >
            <span dir="ltr" className="tabular-nums font-mono">{Math.round(scale * 100)}%</span>
          </button>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={scale >= MAX_SCALE}
            title="تكبير (+)"
            aria-label="تكبير"
            className={`h-11 w-11 disabled:opacity-30 disabled:pointer-events-none ${btnBase}`}
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
          {scale > 1 && (
            <button
              type="button"
              onClick={handleReset}
              title="إعادة ضبط"
              aria-label="إعادة ضبط"
              className={`hidden sm:flex h-11 w-11 ${btnBase}`}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden p-2 sm:p-6 cursor-grab active:cursor-grabbing"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={() => { dragStartRef.current = null; }}
        onClick={(e) => {
          if (e.target === e.currentTarget && scale === 1) handleClose();
        }}
      >
        <div
          style={{
            transform: `translate3d(${position.x}px, ${position.y}px, 0) scale(${scale})`,
            transition: isTransitioning ? "transform 240ms cubic-bezier(0.16, 1, 0.3, 1)" : "none",
          }}
          className="relative max-h-full max-w-full origin-center will-change-transform"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            draggable={false}
            className="max-h-[82vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl pointer-events-none border border-border/30"
          />
        </div>
      </div>

      <div className="border-t border-border-strong bg-popover/90 px-4 py-2.5 text-center text-xs text-muted-foreground backdrop-blur-md">
        <span>اضغط مرتين للتكبير السريع أو استخدم أزرار التكبير</span>
      </div>
    </div>,
    document.body
  );
}
