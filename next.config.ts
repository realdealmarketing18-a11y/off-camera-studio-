import type { NextConfig } from "next";

// Static export so the app can be hosted as a Claude artifact (opens on iPhone).
// scripts/relativize.mjs then makes the /_next/ paths relative.
const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
