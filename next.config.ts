import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async redirects() {
    return [
      { source: "/jour/:id", destination: "/", permanent: false },
      { source: "/question/:id", destination: "/", permanent: false },
      { source: "/connexions", destination: "/evenements", permanent: false },
    ];
  },
};

export default nextConfig;
