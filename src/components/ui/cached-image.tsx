import React, { useEffect, useState } from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';

interface CachedImageProps extends HTMLMotionProps<'img'> {
  src: string;
  alt: string;
  /** Shown if the main image fails to load */
  fallback?: string;
}

/**
 * Product/media image: lazy-loaded and decoded off the main thread by default,
 * with a short fade-in once loaded and an optional fallback on error.
 * Caching is left to the browser's HTTP cache (no second download through fetch).
 * Pass loading="eager" for above-the-fold images such as the main product photo.
 */
export const CachedImage: React.FC<CachedImageProps> = ({
  src,
  alt,
  fallback,
  loading = 'lazy',
  decoding = 'async',
  // Many product photos are hot-linked from supplier sites that block foreign referrers
  referrerPolicy = 'no-referrer',
  onLoad,
  onError,
  style,
  ...props
}) => {
  const [imgSrc, setImgSrc] = useState<string>(src || fallback || '');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setImgSrc(src || fallback || '');
    setLoaded(false);
  }, [src, fallback]);

  return (
    <motion.img
      {...props}
      src={imgSrc || undefined}
      alt={alt}
      loading={loading}
      decoding={decoding}
      referrerPolicy={referrerPolicy}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      onError={(e) => {
        if (fallback && imgSrc !== fallback) {
          setImgSrc(fallback);
        } else {
          setLoaded(true);
        }
        onError?.(e);
      }}
      style={{
        ...style,
        opacity: loaded ? 1 : 0,
        transition: 'opacity 0.3s ease-in-out',
      }}
    />
  );
};

export default CachedImage;
