import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Don't advertise the framework, and make sure responses are compressed.
  poweredByHeader: false,
  compress: true,
  experimental: {
    // Tree-shake big barrel packages instead of pulling the whole library in.
    optimizePackageImports: ['framer-motion', 'lucide-react'],
  },
};

export default withNextIntl(nextConfig);
