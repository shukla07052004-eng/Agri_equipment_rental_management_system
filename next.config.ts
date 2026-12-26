import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.FIELDSHARE_TEST_DIST_DIR || ".next",
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"] },
    },
  },
};

export default nextConfig;
