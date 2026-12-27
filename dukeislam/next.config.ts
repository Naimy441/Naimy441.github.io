import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Dev only. Next takes a page Firefox is still receiving for a cached one and
    // reloads it, forever. Try removing this after upgrading Next.
    reactDebugChannel: false,
  },
};

export default nextConfig;
