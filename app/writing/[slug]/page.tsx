import React from "react";
import { supabase } from "@/lib/supabase";
import BlogPostClient from "@/components/blog/BlogPostClient";
import { Metadata } from "next";
import { OG_IMAGE } from "@/lib/site";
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

  const coverImage =
    post.blog_post_images && post.blog_post_images.length > 0
      ? post.blog_post_images[0].image_url
      : post.image_url || OG_IMAGE;
  const description =
    post.tagline || previewFromMarkdown(post.content, 160) || undefined;

  return {
    title: post.title,
    description,
    alternates: { canonical: `/writing/${post.slug}` },
    openGraph: {
      title: post.title,
      description,
      type: "article",
      publishedTime: post.published_at || undefined,
      authors: ["Eyitayo Obembe"],
      images: [
        {
          url: coverImage,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: [coverImage],
    },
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
