import React from "react";
import { supabase } from "@/lib/supabase";
import BlogPostClient from "@/components/blog/BlogPostClient";
import { Metadata } from "next";
import { shareMeta } from "@/lib/site";
import { previewFromMarkdown } from "@/lib/plainText";

export const revalidate = 60; // Revalidate every 60 seconds

type Props = {
  params: Promise<{ slug: string }>;
};

// SEO Metadata Generation
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;

  const { data: post } = await supabase
    .from("blog_posts")
    .select("*, blog_post_images(*)")
    .eq("slug", slug)
    .single();

  if (!post) {
    return {
      title: "Post Not Found",
    };
  }

  const description =
    post.tagline || previewFromMarkdown(post.content, 160) || undefined;

  return {
    title: post.title,
    description,
    alternates: { canonical: `/writing/${post.slug}` },
    ...shareMeta({
      path: `/writing/${post.slug}`,
      title: post.title,
      description,
      alt: post.title,
      type: "article",
      publishedTime: post.published_at || undefined,
    }),
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;

  const { data: post } = await supabase
    .from("blog_posts")
    .select("*, blog_post_images(*)")
    .eq("slug", slug)
    .single();

  return <BlogPostClient post={post} />;
}
