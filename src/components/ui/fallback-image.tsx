'use client';
import React, { useCallback, useState } from 'react';

interface FallbackImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  /** Affiché quand il n'y a pas d'image, ou qu'elle ne se charge pas. */
  fallback: React.ReactNode;
}

export function FallbackImage({ src, alt, className, fallback }: FallbackImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  // Une image du HTML initial peut échouer avant l'hydratation : `onError` ne se déclenche alors jamais.
  const checkAlreadyFailed = useCallback(
    (image: HTMLImageElement | null) => {
      if (src && image?.complete && image.naturalWidth === 0) setFailedSrc(src);
    },
    [src]
  );

  if (!src || failedSrc === src) return <>{fallback}</>;
  return <img ref={checkAlreadyFailed} src={src} alt={alt} className={className} onError={() => setFailedSrc(src)} />;
}
