import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['playwright', '@modelcontextprotocol/sdk', '@marrow/core'],
  // Vercel's file tracing misses the dynamic JSON read inside playwright-core
  // (coreBundle.js loads browsers.json at runtime), which crashes every
  // serverless route that transitively imports the crawler. Ship it explicitly.
  outputFileTracingIncludes: {
    '/**': [
      './node_modules/playwright-core/browsers.json',
      '../../node_modules/playwright-core/browsers.json',
    ],
  },
};

export default nextConfig;
