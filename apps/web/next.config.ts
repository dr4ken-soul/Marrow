import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['playwright', '@modelcontextprotocol/sdk', '@marrow/core'],
};

export default nextConfig;
