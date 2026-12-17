"use client";

import React, { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Wraps an image (or any media) so it drifts and moves in depth while it
 * crosses the viewport: it rises slightly, and comes toward the viewer
 * (translateZ + scale) as it reaches the middle of the screen.
 */
export function ParallaxMedia({
  children,
  className,
  strength = 40,
  depth = 60,
}: {
  children: React.ReactNode;
  className?: string;
  /** vertical drift in px */
  strength?: number;
  /** z travel in px */
  depth?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [strength, -strength]);
  const z = useTransform(scrollYProgress, [0, 0.5, 1], [-depth, 0, -depth]);
  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [1.08, 1.02, 1.08]);
  const rotateX = useTransform(scrollYProgress, [0, 0.5, 1], [6, 0, -6]);

  return (
    <div
      ref={ref}
      className={cn("relative overflow-hidden", className)}
      style={{ perspective: 900 }}
    >
      <motion.div
        className="h-full w-full"
        style={
          reduce
            ? undefined
            : { y, z, scale, rotateX, transformStyle: "preserve-3d", willChange: "transform" }
        }
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Text that animates in word by word the moment it enters the view.
 * Quick (about half a second in total), and fully visible when done.
 */
export function ScrollText({
  text,
  className,
  as = "p",
}: {
  text: string;
  className?: string;
  as?: "p" | "span" | "h2";
}) {
  const reduce = useReducedMotion();
  const Tag = motion[as] as typeof motion.p;
  if (reduce) {
    const Plain = as;
    return <Plain className={className}>{text}</Plain>;
  }
  const words = text.split(/(\s+)/);
  const per = Math.min(0.025, 0.45 / Math.max(words.length, 1));
  return (
    <Tag
      className={className}
      aria-label={text}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount: 0.1 }}
      variants={{ shown: { transition: { staggerChildren: per } } }}
    >
      <span aria-hidden="true">
        {words.map((w, i) => (
          <motion.span
            key={i}
            className="inline-block whitespace-pre"
            variants={{
              hidden: { opacity: 0, y: 8, filter: "blur(4px)" },
              shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.35 } },
            }}
          >
            {w}
          </motion.span>
        ))}
      </span>
    </Tag>
  );
}
