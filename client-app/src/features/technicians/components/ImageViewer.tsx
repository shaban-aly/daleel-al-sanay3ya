"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import { createPortal } from "react-dom";
import { Minus, Plus, RotateCcw, X } from "lucide-react";
import { useBodyScrollLock } from "@/lib/hooks/useBodyScrollLock";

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
export function ImageViewer({
  src,
  alt = "صورة الصنايعي",
  title,
  open,
  onClose,
}: ImageViewerProps) {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useBodyScrollLock(open);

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

  useEffect(() => {
    if (open) {
      setScale(1);
      setPosition({ x: 0, y: 0 });
      setIsTransitioning(false);
    }
  }, [open, src]);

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
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "+" || e.key === "=") handleZoomIn();
      else if (e.key === "-") handleZoomOut();
      else if (e.key === "0") handleReset();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose, handleZoomIn, handleZoomOut, handleReset]);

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
          const offsetX = (rect.width / 2 - touch.clientX) * 0.6;
          const offsetY = (rect.height / 2 - touch.clientY) * 0.6;
          setPosition({ x: offsetX, y: offsetY });
        }
        return;
      }
      lastTapRef.current = now;

      if (scaleRef.current > 1) {
        setIsTransitioning(false);
        dragStartRef.current = {
          x: touch.clientX - posRef.current.x,
          y: touch.clientY - posRef.current.y,
        };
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
      const newScale = Math.min(
        Math.max(pinchStartScaleRef.current * factor, MIN_SCALE),
        MAX_SCALE
      );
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

  if (!open || !src || !mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || alt || "معاينة الصورة"}
      className="fixed inset-0 z-50 flex flex-col bg-black/95 select-none touch-none"
    >
      {/* شريط الأدوات العلوي */}
      <header className="relative z-20 flex items-center justify-between border-b border-white/10 bg-black/50 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق العارض"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20 active:scale-95 cursor-pointer"
          >
            <X className="size-5" />
          </button>
          {title && (
            <h3 className="truncate text-sm sm:text-base font-bold text-white">
              {title}
            </h3>
          )}
        </div>

        {/* أزرار التكبير والتصغير */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={scale <= MIN_SCALE}
            title="تصغير (-)"
            aria-label="تصغير"
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none active:scale-95 cursor-pointer"
          >
            <Minus className="size-4" />
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="إعادة الحجم الافتراضي"
            aria-label="إعادة الحجم الافتراضي"
            className="flex h-10 min-w-12 items-center justify-center rounded-lg bg-white/10 px-2 text-xs font-bold font-mono text-white transition-colors hover:bg-white/20 active:scale-95 cursor-pointer"
          >
            {Math.round(scale * 100)}%
          </button>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={scale >= MAX_SCALE}
            title="تكبير (+)"
            aria-label="تكبير"
            className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none active:scale-95 cursor-pointer"
          >
            <Plus className="size-4" />
          </button>

          {scale > 1 && (
            <button
              type="button"
              onClick={handleReset}
              title="إعادة ضبط"
              aria-label="إعادة ضبط"
              className="hidden sm:flex h-10 w-10 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 active:scale-95 cursor-pointer"
            >
              <RotateCcw className="size-4" />
            </button>
          )}
        </div>
      </header>

      {/* منطقة عرض الصورة */}
      <main
        className="relative flex flex-1 items-center justify-center overflow-hidden p-2 sm:p-6 cursor-grab active:cursor-grabbing"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={() => { dragStartRef.current = null; }}
        onClick={(e) => {
          if (e.target === e.currentTarget && scale === 1) onClose();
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
            className="max-h-[82vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl pointer-events-none"
          />
        </div>
      </main>

      {/* تلميح سفلي للمستخدم */}
      <footer className="border-t border-white/10 bg-black/50 px-4 py-2.5 text-center text-xs text-white/70 backdrop-blur-md">
        <span>اضغط مرتين للتكبير السريع أو استخدم أزرار التكبير</span>
      </footer>
    </div>,
    document.body
  );
}
