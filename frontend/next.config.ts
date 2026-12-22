import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Old receipt addresses, from before every receipt shared one page.
  async redirects() {
    return [
      { source: '/receipts/local/:ref', destination: '/receipts/view?ref=:ref', permanent: false },
      { source: '/receipts/by-client-id/:ref', destination: '/receipts/view?ref=:ref', permanent: false },
      { source: '/receipts/:id([a-f0-9]{24})', destination: '/receipts/view?id=:id', permanent: false },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${process.env.BACKEND_URL}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
