import type { NextConfig } from "next";

// Normal build: the full app with its server routes (Vercel, or `npm start`).
// PHONE_BUILD=1 (set by `npm run build:phone`): a static export that runs as a Claude
// artifact; scripts/build-phone.mjs sets it up and makes the paths relative.
const phone = process.env.PHONE_BUILD === "1";

const nextConfig: NextConfig = {
  ...(phone ? { output: "export" as const } : {}),
  env: { NEXT_PUBLIC_PHONE_BUILD: phone ? "1" : "0" },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
