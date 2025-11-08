import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
      {
        protocol: "https",
        hostname: "placehold.co",
      },
    ],
  },
  // Empty turbopack config to silence the warning
  // The filesystem error is usually harmless and related to dev mode file watching
  turbopack: {},

  allowedDevOrigins: ["plenteously-unsafetied-shaunna.ngrok-free.dev"]
};

export default nextConfig;
