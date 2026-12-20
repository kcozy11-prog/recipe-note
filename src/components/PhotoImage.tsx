import { ReactNode, useEffect, useRef, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { isStaticPhotoPath, loadPhotoDataUrl } from '../utils/mediaStore';

interface PhotoImageProps {
  photoId?: string;
  alt: string;
  className?: string;
  eager?: boolean;
  fallback?: ReactNode;
  onClick?: (resolvedSrc: string) => void;
}

type LoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

export function PhotoImage({
  photoId,
  alt,
  className = '',
  eager = false,
  fallback,
  onClick,
}: PhotoImageProps) {
  const isStatic = isStaticPhotoPath(photoId);
  const [src, setSrc] = useState<string | null>(() =>
    photoId && isStatic ? photoId : null
  );
  const [status, setStatus] = useState<LoadStatus>(() => {
    if (!photoId) return 'error';
    return isStatic ? 'loaded' : 'idle';
  });
  const [shouldLoad, setShouldLoad] = useState<boolean>(
    () => eager || isStatic || typeof IntersectionObserver === 'undefined'
  );
  const placeholderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!photoId) {
      setSrc(null);
      setStatus('error');
      return;
    }
    if (isStaticPhotoPath(photoId)) {
      setSrc(photoId);
      setStatus('loaded');
      setShouldLoad(true);
      return;
    }
    setSrc(null);
    setStatus('idle');
    setShouldLoad(eager || typeof IntersectionObserver === 'undefined');
  }, [photoId, eager]);

  useEffect(() => {
    if (!photoId || isStaticPhotoPath(photoId) || shouldLoad) return;
    const node = placeholderRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [photoId, shouldLoad]);

  useEffect(() => {
    if (!photoId || isStaticPhotoPath(photoId) || !shouldLoad) return;
    let active = true;
    setStatus('loading');
    loadPhotoDataUrl(photoId)
      .then((resolved) => {
        if (!active) return;
        if (resolved) {
          setSrc(resolved);
          setStatus('loaded');
        } else {
          setSrc(null);
          setStatus('error');
        }
      })
      .catch(() => {
        if (!active) return;
        setSrc(null);
        setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [photoId, shouldLoad]);

  if (!photoId) return null;

  if (status === 'error') {
    if (fallback !== undefined) return <>{fallback}</>;
    return (
      <div
        role="img"
        aria-label={`${alt} (사진을 불러올 수 없음)`}
        className={`flex items-center justify-center bg-[#F3EDE3] text-[#B5A99A] ${className}`}
      >
        <ImageOff className="h-5 w-5" />
      </div>
    );
  }

  if (!src || status === 'idle' || status === 'loading') {
    return (
      <div
        ref={placeholderRef}
        aria-hidden="true"
        className={`animate-pulse bg-[#EFE9DF] ${className}`}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setStatus('error')}
      onClick={onClick ? () => onClick(src) : undefined}
    />
  );
}
