"use client";

import React, { useState } from "react";
import { ArrowLeft, Github, Globe } from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";
import ReactMarkdown from "react-markdown";
import MarkdownImage from "@/components/blog/MarkdownImage";
import { Reveal, Stagger, RevealItem } from "@/components/motion/Reveal";
import { ParallaxMedia } from "@/components/motion/ScrollMotion";
import MarkdownErrorBoundary from "@/components/MarkdownErrorBoundary";
import ImageLightbox from "@/components/projects/ImageLightbox";
import { Database } from "@/types/supabase";
import PrevNextNav, { type NavItem } from "@/components/PrevNextNav";

type Project = Database["public"]["Tables"]["projects"]["Row"] & {
  project_images?: Database["public"]["Tables"]["project_images"]["Row"][];
};

interface ProjectPageClientProps {
  project: Project;
  prev?: NavItem | null;
  next?: NavItem | null;
}

export default function ProjectPageClient({ project, prev = null, next = null }: ProjectPageClientProps) {
  // Use the sorted images
  const images =
    project.project_images?.sort((a, b) => a.order_index - b.order_index) || [];
  const heroImage = images.length > 0 ? images[0].image_url : null;
  const galleryImages = images.length > 1 ? images.slice(1) : [];
  const lightboxImages = galleryImages.map((img, idx) => ({
    src: img.image_url,
    alt: img.alt_text || `${project.title} screenshot ${idx + 1}`,
  }));
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  return (
    <div className="min-h-screen pb-24">
      {/* Hero / Slideshow Section */}
      <div className="relative h-[50vh] md:h-[60vh] w-full bg-muted overflow-hidden rounded-lg">
        {heroImage && (
          <motion.div
            initial={{ scale: 1.1, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="w-full h-full"
          >
            <ParallaxMedia className="w-full h-full" strength={60} depth={80}>
              <img
                src={heroImage}
                alt={project.title}
                className="w-full h-full object-cover"
              />
            </ParallaxMedia>
            <div className="absolute inset-0 bg-black/40" />
          </motion.div>
        )}

        <div className="absolute top-24 left-0 w-full px-4 md:px-12 container mx-auto z-10">
          <Reveal kind="right" delay={0.2}>
            <Link
              href="/projects"
              className="inline-flex items-center gap-2 text-white/80 hover:text-white mb-6 transition-colors bg-black/20 p-2 rounded-full backdrop-blur-sm"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Projects
            </Link>
          </Reveal>
        </div>

        <div className="absolute bottom-0 left-0 w-full p-6 md:p-12 bg-gradient-to-t from-black/85 via-black/40 to-transparent pt-32">
          <div className="container mx-auto max-w-4xl">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl md:text-6xl font-bold mb-4 text-white drop-shadow-md"
            >
              {project.title}
            </motion.h1>
            <Stagger className="flex flex-wrap gap-2 mb-6" delay={0.25} gap={0.05}>
              {project.tags?.map((tag) => (
                <RevealItem
                  as="span"
                  kind="scale"
                  key={tag}
                  className="px-3 py-1 bg-white/15 text-white rounded-full text-sm font-medium border border-white/25 backdrop-blur-sm"
                >
                  {tag}
                </RevealItem>
              ))}
            </Stagger>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 max-w-4xl mt-8">
        {/* Actions */}
        <Reveal className="flex flex-wrap gap-4 mb-12 border-b pb-8">
          {project.project_url && (
            <a
              href={project.project_url}
              data-track="project_live"
              data-track-label={project.title}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-transform hover:-translate-y-0.5"
            >
              <Globe className="w-5 h-5" /> Visit Live App
            </a>
          )}
          {project.github_url && (
            <a
              href={project.github_url}
              data-track="project_source"
              data-track-label={project.title}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-6 py-3 border bg-card hover:bg-muted rounded-lg font-medium transition-transform hover:-translate-y-0.5"
            >
              <Github className="w-5 h-5" /> View Source Code
            </a>
          )}
        </Reveal>

        {/* Description */}
        <div className="grid grid-cols-1 gap-12">
          <Reveal className="prose prose-lg dark:prose-invert max-w-none" amount={0.05}>
            <h2 className="text-2xl font-bold mb-4">About the Project</h2>
            <MarkdownErrorBoundary>
              <ReactMarkdown
                components={{
                  img: MarkdownImage,
                  a: ({ node, ...props }) => (
                    <a
                      {...props}
                      className="text-primary underline hover:text-primary/80"
                      target="_blank"
                      rel="noopener noreferrer"
                    />
                  ),
                }}
              >
                {project.description || "No description provided."}
              </ReactMarkdown>
            </MarkdownErrorBoundary>
          </Reveal>

          {/* Gallery (if extra images exist) */}
          {galleryImages.length > 0 && (
            <div className="space-y-6">
              <motion.h2
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="text-2xl font-bold"
              >
                Gallery
              </motion.h2>
              {/* Masonry: every image keeps its own shape, nothing is cropped
                  except very tall full-page shots, which the viewer shows whole */}
              <div className="columns-1 sm:columns-2 gap-4">
                {galleryImages.map((img, idx) => (
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * (idx % 4), ease: "easeOut" }}
                    viewport={{ amount: 0.15, once: true }}
                    key={img.id}
                    onClick={() => setViewerIndex(idx)}
                    aria-label={`Open ${lightboxImages[idx].alt}`}
                    className="group relative mb-4 block w-full break-inside-avoid overflow-hidden rounded-xl border border-border bg-muted cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <img
                      src={img.image_url}
                      alt={lightboxImages[idx].alt}
                      loading="lazy"
                      className="block w-full h-auto max-h-[40rem] object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <span className="pointer-events-none absolute inset-0 bg-black/0 transition-colors duration-300 group-hover:bg-black/10" />
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          <PrevNextNav prev={prev} next={next} label="More projects" />
        </div>
      </div>

      <ImageLightbox
        images={lightboxImages}
        index={viewerIndex}
        onIndexChange={setViewerIndex}
      />
    </div>
  );
}
