"use client";
import React, { useRef } from "react";
import { Mail, Github, ArrowUpRight, Mouse } from "lucide-react";
import { Reveal, Stagger, RevealItem } from "./motion/Reveal";

export default function Footer() {
  const links: { name: string; href: string }[] = [
    {
      name: "GitHub",
      href: "https://github.com/davistar21",
    },
    {
      name: "LinkedIn",
      href: "https://www.linkedin.com/in/eyitayo-obembe/",
    },
    {
      name: "Twitter",
      href: "https://x.com/davistar21",
    },
    {
      name: "Whatsapp",
      href:
        "https://wa.me/2348085716180?text=" +
        "Hello, I am interested in your services",
    },
    {
      name: "Mail",
      href: "mailto:eyitayobembe@gmail.com",
    },
  ];
  return (
    <footer id="connect" className="pt-8 mt-8 space-y-4 px-4 md:px-8">
      <Reveal as="h1" kind="blur" className="text-lg font-semibold">Connect</Reveal>
      <Reveal as="p" delay={0.08} className="text-muted-foreground">
        Feel free to contact me at{" "}
        <a
          href="mailto:eyitayobembe@gmail.com"
          className="text-foreground hover:underline"
        >
          eyitayobembe@gmail.com
        </a>
      </Reveal>
      <Stagger className="flex flex-wrap gap-2 md:gap-4 mb-16" gap={0.06}>
        {links.map((link) => (
          <RevealItem as="span" kind="scale" key={link.name}>
          <a
              href={link.href}
              data-track="social"
              data-track-label={link.name}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MouseFollowButton className="items-center  flex gap-[2px] bg-muted shadow-md rounded-full px-2 md:px-3 py-[6px] text-sm text-foreground/80  hover:bg-accent transition-colors">
              {link.name} <ArrowUpRight size={16} className="rotate-5" />
            </MouseFollowButton>
          </a>
          </RevealItem>
        ))}
      </Stagger>
      <Reveal amount={0.1}>
        <ContactForm />
      </Reveal>
      <Reveal kind="fade" className="text-sm text-muted-foreground mt-4 border-t pt-4 pb-6 text-center flex gap-4 justify-around items-center">
        <div>
          &copy; {new Date().getFullYear()} Obembe Eyitayo. All rights reserved.
        </div>
      </Reveal>
    </footer>
  );
}

import { useState, useEffect } from "react";
import ThemeToggle from "./ThemeToggle";
import ContactForm from "./ContactForm";

export function MouseFollowButton({
  children,
  disabled = false,
  className = "",
}: {
  children?: React.ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [transform, setTransform] = useState("translate(0, 0) scale(1)");

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const button = buttonRef.current;
    if (!button) return;

    const rect = button.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const offsetX = (x - centerX) / 8;
    const offsetY = (y - centerY) / 8;

    setTransform(`translate(${offsetX}px, ${offsetY}px) scale(1.02)`);
  };

  const handleMouseLeave = () => {
    setTransform("translate(0, 0) scale(1)");
  };

  return (
    <button
      ref={buttonRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      disabled={disabled}
      className={`transition-transform transition-colors duration-300 ease-out cursor-pointer ${className}`}
      style={{ transform }}
    >
      {children || "Hover Me"}
    </button>
  );
}
