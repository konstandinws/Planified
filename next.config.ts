import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export to `out/`: the app is 100% client-side (localStorage), and the
  // Electron app serves these files directly. Cache Components and Partial
  // Prefetching aren't supported with static exports, so they stay off.
  output: "export",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
