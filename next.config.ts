import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
