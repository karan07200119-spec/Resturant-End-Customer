import { useEffect } from 'react';

// Cloudinary can hand out a square PNG of the logo (home-screen icons must be PNG).
const pngIcon = (url, size) => {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/upload/')) return null;
  return url.replace('/upload/', `/upload/f_png,w_${size},h_${size},c_fill,q_auto/`);
};

/**
 * Gives every restaurant its own "install" details: when a guest adds the app to the home screen from
 * /bikaner/bikaner-1, the icon opens that restaurant (not the site root) and carries its name and logo.
 */
export default function useRestaurantManifest({ name, slug, outlet, logo }) {
  useEffect(() => {
    if (!name || !slug || !outlet) return undefined;
    const origin = window.location.origin;
    const start = `/${slug}/${outlet}`;
    const file = (f) => `${origin}/${f}`;

    const manifest = {
      id: start,
      name,
      short_name: name.slice(0, 14),
      description: `Order from your table at ${name}`,
      start_url: start,
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      theme_color: '#1c1410',
      background_color: '#faf7f3',
      icons: [
        { src: pngIcon(logo, 192) || file('pwa-192.png'), sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: pngIcon(logo, 512) || file('pwa-512.png'), sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: file('pwa-maskable-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));

    let link = document.querySelector('link[rel="manifest"]');
    const created = !link;
    if (!link) { link = document.createElement('link'); link.rel = 'manifest'; document.head.appendChild(link); }
    const prevManifest = link.getAttribute('href');
    link.setAttribute('href', url);

    const touch = document.querySelector('link[rel="apple-touch-icon"]');
    const prevTouch = touch?.getAttribute('href');
    const touchSrc = pngIcon(logo, 180);
    if (touch && touchSrc) touch.setAttribute('href', touchSrc);

    const appTitle = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    const prevAppTitle = appTitle?.getAttribute('content');
    appTitle?.setAttribute('content', name.slice(0, 14));
    const prevTitle = document.title;
    document.title = name;

    return () => {
      if (created) link.remove(); else link.setAttribute('href', prevManifest);
      if (touch && prevTouch) touch.setAttribute('href', prevTouch);
      if (appTitle && prevAppTitle) appTitle.setAttribute('content', prevAppTitle);
      document.title = prevTitle;
      URL.revokeObjectURL(url);
    };
  }, [name, slug, outlet, logo]);
}