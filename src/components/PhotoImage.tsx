import { useEffect, useState } from 'react';
import { loadPhotoDataUrl } from '../utils/mediaStore';

interface PhotoImageProps {
  photoId?: string;
  alt: string;
  className?: string;
  onClick?: (resolvedSrc: string) => void;
}

export function PhotoImage({ photoId, alt, className, onClick }: PhotoImageProps) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!photoId) {
      setSrc(null);
      return;
    }
    loadPhotoDataUrl(photoId).then((resolved) => {
      if (active) setSrc(resolved);
    });
    return () => {
      active = false;
    };
  }, [photoId]);

  if (!src) return null;

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      onClick={onClick ? () => onClick(src) : undefined}
    />
  );
}
