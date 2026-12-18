import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Basic browser safety: the site can't be shown inside another website's frame (click tricks),
  // files are opened as their real type, and other sites see only our domain in the referrer.
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Strict-Transport-Security", value: "max-age=15552000" },
      ],
    }];
  },
};

export default nextConfig;
