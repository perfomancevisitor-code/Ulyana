import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // NEXT_DIST_DIR нужен только для параллельного тестового сервера.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
  },
};

export default nextConfig;
