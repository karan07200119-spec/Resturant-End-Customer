import { useState } from 'react';
import { imgUrl } from '../utils/img';

// Lazy image with a soft fade-in and a clean fallback if it fails to load.
export default function SmartImg({ src, alt = '', width = 400, className = '' }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <div className={`img-ph ${className}`} aria-hidden="true" />;
  return (
    <img
      className={`img ${loaded ? 'img--in' : ''} ${className}`}
      src={imgUrl(src, width)}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
    />
  );
}
