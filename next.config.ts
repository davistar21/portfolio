import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The share-image route reads these from disk at request time.
  outputFileTracingIncludes: {
    "/api/og": ["./lib/og/fonts/**", "./public/me.png"],
    "/og/*": ["./lib/og/fonts/**", "./public/me.png"],
  },
  images: {
    domains: ["qrmphlycjvabrzcrhcqh.supabase.co"],
  },
  async redirects() {
    return [
      {
        source: "/resume",
        destination: "/resume.pdf",
        permanent: false,
      },
      { source: "/blog", destination: "/writing", permanent: true },
      { source: "/blog/:slug", destination: "/writing/:slug", permanent: true },
    ];
  },
};

export default nextConfig;
