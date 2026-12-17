"use client";

import React from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";

type Kind = "fade" | "up" | "down" | "left" | "right" | "scale" | "blur";

const offsets: Record<Kind, Record<string, number | string>> = {
  fade: {},
  up: { y: 24 },
  down: { y: -24 },
  left: { x: 24 },
  right: { x: -24 },
  scale: { scale: 0.94 },
  blur: { y: 12, filter: "blur(8px)" },
};

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * Entrance animation for a single element. Plays once, when the element
 * first scrolls into view (or on load if it starts in view).
 */
export function Reveal({
  children,
  as = "div",
  kind = "up",
  delay = 0,
  duration = 0.7,
  className,
  amount = 0.2,
}: {
  children: React.ReactNode;
  as?: "div" | "section" | "li" | "span" | "p" | "header" | "article" | "ul" | "h1" | "h2";
  kind?: Kind;
  delay?: number;
  duration?: number;
  className?: string;
  amount?: number;
}) {
  const reduce = useReducedMotion();
  const Tag = motion[as] as typeof motion.div;
  const hidden = reduce ? { opacity: 0 } : { opacity: 0, ...offsets[kind] };
  const shown = reduce
    ? { opacity: 1 }
    : { opacity: 1, x: 0, y: 0, scale: 1, filter: "blur(0px)" };
  return (
    <Tag
      className={className}
      initial={hidden}
      whileInView={shown}
      viewport={{ once: true, amount }}
      transition={{ duration: reduce ? 0.2 : duration, delay, ease }}
    >
      {children}
    </Tag>
  );
}

/** Parent that staggers its <RevealItem> children in. */
export function Stagger({
  children,
  as = "div",
  className,
  gap = 0.08,
  delay = 0,
  amount = 0.15,
}: {
  children: React.ReactNode;
  as?: "div" | "ul" | "section" | "ol";
  className?: string;
  gap?: number;
  delay?: number;
  amount?: number;
}) {
  const Tag = motion[as] as typeof motion.div;
  return (
    <Tag
      className={className}
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount }}
      variants={{ hidden: {}, shown: { transition: { staggerChildren: gap, delayChildren: delay } } }}
    >
      {children}
    </Tag>
  );
}

export function RevealItem({
  children,
  as = "div",
  kind = "up",
  className,
}: {
  children: React.ReactNode;
  as?: "div" | "li" | "span" | "a" | "p" | "article";
  kind?: Kind;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const Tag = motion[as] as typeof motion.div;
  const variants: Variants = {
    hidden: reduce ? { opacity: 0 } : { opacity: 0, ...offsets[kind] },
    shown: {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      filter: "blur(0px)",
      transition: { duration: reduce ? 0.2 : 0.6, ease },
    },
  };
  return (
    <Tag className={className} variants={variants}>
      {children}
    </Tag>
  );
}
