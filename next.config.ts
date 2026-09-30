import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // NEXT_DIST_DIR нужен только для параллельного тестового сервера.
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
