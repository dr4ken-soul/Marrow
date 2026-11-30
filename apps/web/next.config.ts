import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['playwright', '@modelcontextprotocol/sdk', '@marrow/core'],
  eslint: { ignoreDuringBuilds: true },
};

export default nextConfig;
