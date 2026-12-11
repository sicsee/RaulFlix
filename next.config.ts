import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow dev-server access from common LAN IPs (mobile testing over plain HTTP).
  // Hostname-only patterns (no protocol/port), per Next.js allowedDevOrigins.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "image.tmdb.org",
      },
      {
        protocol: "https",
        hostname: "api.qrserver.com",
      },
    ],
  },
};

export default nextConfig;
