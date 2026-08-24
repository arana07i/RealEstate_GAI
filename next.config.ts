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

  // Server external packages
  serverExternalPackages: ['@supabase/supabase-js'],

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
  },
};

export default nextConfig;
