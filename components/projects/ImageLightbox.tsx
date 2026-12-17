"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type LightboxImage = { src: string; alt: string };

interface ImageLightboxProps {
  images: LightboxImage[];
  /** index of the open image, or null when closed */
  index: number | null;
  onIndexChange: (index: number | null) => void;
}

const SWIPE_DISTANCE = 80;
const SWIPE_VELOCITY = 400;

export default function ImageLightbox({
  images,
  index,
  onIndexChange,
}: ImageLightboxProps) {
  const [mounted, setMounted] = useState(false);
  // +1 when moving forward, -1 backward, so the slide comes from the right side
  const [direction, setDirection] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);

  const open = index !== null;
  const count = images.length;
  const many = count > 1;

  useEffect(() => setMounted(true), []);

  const close = useCallback(() => onIndexChange(null), [onIndexChange]);

  const go = useCallback(
    (step: number) => {
      if (index === null || !many) return;
      setDirection(step);
      onIndexChange((index + step + count) % count);
    },
    [index, many, count, onIndexChange],
  );

  const jump = useCallback(
    (target: number) => {
      if (index === null || target === index) return;
      setDirection(target > index ? 1 : -1);
      onIndexChange(target);
    },
    [index, onIndexChange],
  );

  // Keyboard, scroll lock and focus while open
  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, [open, close, go]);

  // Warm the neighbours so next/prev feel instant
  useEffect(() => {
    if (index === null || !many) return;
    [index + 1, index - 1].forEach((i) => {
      const img = new Image();
      img.src = images[(i + count) % count].src;
    });
  }, [index, many, count, images]);

  // Keep the active thumbnail in view
  useEffect(() => {
    if (index === null) return;
    const thumb = thumbsRef.current?.querySelector<HTMLElement>(
      `[data-thumb="${index}"]`,
    );
    thumb?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [index]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) go(1);
    else if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) go(-1);
  };

  if (!mounted) return null;

  const current = index !== null ? images[index] : null;

  return createPortal(
    <AnimatePresence>
      {open && current && (
        <motion.div
          key="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Image viewer"
          className="fixed inset-0 z-[100] flex flex-col bg-black/90 backdrop-blur-md text-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          {/* Top bar */}
          <div className="flex items-center justify-between px-4 py-3 md:px-6">
            <span className="text-sm tabular-nums text-white/70" aria-live="polite">
              {index! + 1} / {count}
            </span>
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label="Close viewer"
              className="rounded-full p-2 text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Stage: clicking the empty backdrop closes */}
          <div
            className="relative flex flex-1 items-center justify-center overflow-hidden px-4 md:px-20"
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
              <motion.img
                key={current.src + index}
                src={current.src}
                alt={current.alt}
                custom={direction}
                variants={{
                  enter: (d: number) => ({ x: d * 60, opacity: 0 }),
                  center: { x: 0, opacity: 1 },
                  exit: (d: number) => ({ x: d * -60, opacity: 0 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.25, ease: "easeOut" }}
                drag={many ? "x" : false}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.6}
                onDragEnd={onDragEnd}
                draggable={false}
                className="max-h-full max-w-full select-none rounded-lg object-contain shadow-2xl md:cursor-grab md:active:cursor-grabbing"
              />
            </AnimatePresence>

            {many && (
              <>
                <NavButton side="left" onClick={() => go(-1)} />
                <NavButton side="right" onClick={() => go(1)} />
              </>
            )}
          </div>

          {/* Caption + thumbnails */}
          <div className="px-4 pb-4 pt-3 md:px-6">
            {current.alt && (
              <p className="mx-auto mb-3 max-w-2xl text-center text-sm text-white/70">
                {current.alt}
              </p>
            )}
            {many && (
              <div
                ref={thumbsRef}
                className="mx-auto flex max-w-4xl gap-2 overflow-x-auto pb-1 [scrollbar-width:none] justify-start md:justify-center"
              >
                {images.map((img, i) => (
                  <button
                    key={img.src + i}
                    type="button"
                    data-thumb={i}
                    onClick={() => jump(i)}
                    aria-label={`Show image ${i + 1}`}
                    aria-current={i === index}
                    className={cn(
                      "h-14 w-14 shrink-0 overflow-hidden rounded-md border-2 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
                      i === index
                        ? "border-white opacity-100"
                        : "border-transparent opacity-50 hover:opacity-90",
                    )}
                  >
                    <img src={img.src} alt="" className="h-full w-full object-cover object-top" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function NavButton({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "Previous image" : "Next image"}
      className={cn(
        "absolute top-1/2 -translate-y-1/2 rounded-full border border-white/15 bg-black/40 p-2.5 text-white/85 backdrop-blur-sm transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 md:p-3",
        side === "left" ? "left-2 md:left-6" : "right-2 md:right-6",
      )}
    >
      <Icon className="h-5 w-5 md:h-6 md:w-6" />
    </button>
  );
}
