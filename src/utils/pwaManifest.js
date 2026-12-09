// "Add to Home Screen" must open abc.com/<restaurant>/<outlet>, not abc.com.
//
// iPhone: with a web manifest, Safari opens the manifest's start_url ("/"). Without one, it opens the exact page
// the guest was on, which is what we want. So on iPhone/iPad the manifest link is removed while the guest is on
// a restaurant page (the icon comes from apple-touch-icon, so nothing is lost).
// Android/Chrome keep the manifest (needed for the install prompt) and share storage with the browser, so the
// installed app reopens on the guest's table through the saved last page.
const isIos = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function setInstallManifest({ name } = {}) {
  try {
    if (isIos()) document.querySelectorAll('link[rel="manifest"]').forEach((l) => l.remove());
    const title = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (title && name) title.setAttribute('content', name.slice(0, 20));
  } catch { /* the app works without it */ }
}
