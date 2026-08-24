import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Enable React strict mode for development
  reactStrictMode: true,

  // Enable built-in compression (gzip/brotli)
  compress: true,

  // Optimize images
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
    // Use modern formats (WebP/AVIF) automatically
    formats: ['image/avif', 'image/webp'],
    // Minimum cache TTL for optimized images (1 year)
    minimumCacheTTL: 31536000,
    qualities: [80],
    // Device sizes for responsive images
    deviceSizes: [390, 480, 640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    // Image sizes for different breakpoints
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },

  // Webpack optimizations
  webpack: (config, { dev, isServer }) => {
    // Optimize framer-motion - mark as side-effect-free for tree-shaking
    config.module.rules.push({
      test: /framer-motion/,
      sideEffects: false,
    });

    // Remove unused polyfills
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
    };

    // Optimize CSS in production
    if (!dev) {
      config.optimization = {
        ...config.optimization,
        minimize: true,
        minimizer: [
          ...(config.optimization?.minimizer || []),
        ],
      };
    }

    return config;
  },

  // Server external packages
  serverExternalPackages: ['@supabase/supabase-js'],

  // Output settings for production
  output: 'standalone',

  // Disable x-powered-by header
  poweredByHeader: false,

  // Generate ETags
  generateEtags: true,

  // Trailing slash
  trailingSlash: false,

  // Skip empty static page generation for dynamic routes
  skipTrailingSlashRedirect: true,

  // Experimental features
  experimental: {
    // Optimize package imports for better tree-shaking
    optimizePackageImports: ['lucide-react', 'framer-motion', '@radix-ui/react-icons'],
    // Optimize CSS
    optimizeCss: true,
  },
};

export default nextConfig;
