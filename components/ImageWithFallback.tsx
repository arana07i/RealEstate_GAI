import Image from 'next/image';
import { useMemo } from 'react';
import { PLACEHOLDER_IMAGE } from '@/lib/utils';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  className?: string;
  sizes?: string;
  priority?: boolean;
  /** Enable blur placeholder effect */
  placeholder?: 'blur' | 'empty';
  /** Quality of the image (1-100) */
  quality?: number;
}

// Simple hash-based blur data URL generator for placeholders
function generateBlurDataURL(): string {
  return 'data:image/svg+xml;base64,' + btoa(
    '<svg xmlns="http://www.w3.org/2000/svg" width="4" height="4" viewBox="0 0 4 4"><rect width="4" height="4" fill="%231e1e22"/></svg>'
  );
}

export function ImageWithFallback({
  src,
  alt,
  fill,
  width,
  height,
  className,
  sizes,
  priority,
  placeholder = 'empty',
  quality = 80,
}: ImageWithFallbackProps) {
  // Memoize the blur data URL to avoid regeneration on every render
  const blurDataURL = useMemo(generateBlurDataURL, []);

  // Determine if the image is external (from Supabase storage)
  const isExternal = src.startsWith('http');

  // Use the placeholder image if src is empty or invalid
  const imageSrc = src || PLACEHOLDER_IMAGE;

  if (fill) {
    return (
      <Image
        src={imageSrc}
        alt={alt}
        fill
        className={className}
        sizes={sizes}
        priority={priority}
        // Enable optimization for external images, disable for local (already optimized)
        unoptimized={!isExternal}
        placeholder={placeholder}
        blurDataURL={placeholder === 'blur' ? blurDataURL : undefined}
        quality={quality}
      />
    );
  }

  return (
    <Image
      src={imageSrc}
      alt={alt}
      width={width || 400}
      height={height || 300}
      className={className}
      sizes={sizes}
      priority={priority}
      unoptimized={!isExternal}
      placeholder={placeholder}
      blurDataURL={placeholder === 'blur' ? blurDataURL : undefined}
      quality={quality}
    />
  );
}
