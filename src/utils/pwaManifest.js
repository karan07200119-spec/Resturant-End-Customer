// The install manifest is built per restaurant and outlet, so "Add to Home Screen" on iPhone and Android
// opens abc.com/<restaurant>/<outlet> (the Visit ID screen), not abc.com.
export function setInstallManifest({ slug, outlet, name }) {
  try {
    const origin = window.location.origin;
    const path = `/${slug}/${outlet}`;
    const title = name || 'Dine';
    const manifest = {
      name: title,
      short_name: title.length > 12 ? title.slice(0, 12) : title,
      id: path,
      start_url: `${path}?source=pwa`,
      scope: '/',
      display: 'standalone',
      orientation: 'portrait',
      theme_color: '#1c1410',
      background_color: '#faf7f3',
      icons: [
        { src: `${origin}/pwa-192.png`, sizes: '192x192', type: 'image/png' },
        { src: `${origin}/pwa-512.png`, sizes: '512x512', type: 'image/png' },
        { src: `${origin}/pwa-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' }));
    let link = document.querySelector('link[rel="manifest"]');
    if (!link) { link = document.createElement('link'); link.rel = 'manifest'; document.head.appendChild(link); }
    if (link.dataset.blob) URL.revokeObjectURL(link.dataset.blob);
    link.href = url;
    link.dataset.blob = url;

    // iPhone uses these for the icon label and for the address it opens when the page has no manifest support
    const title_ = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (title_) title_.setAttribute('content', title.slice(0, 20));
  } catch { /* the app works without it */ }
}
