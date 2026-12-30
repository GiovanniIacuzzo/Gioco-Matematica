export const policy = {
  'X-Robots-Tag': 'noindex, nofollow',
  'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'",
  // Check Google Identity and Wasm in Safari and Chrome before enforcement.
  'Content-Security-Policy-Report-Only': [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval' https://accounts.google.com/gsi/client",
    "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
    "connect-src 'self' https://accounts.google.com/gsi/ https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://www.googleapis.com",
    "img-src 'self' data: blob: https://*.googleusercontent.com https://accounts.google.com",
    'frame-src https://accounts.google.com/gsi/',
    "worker-src 'self' blob:",
  ].join('; '),
};
export function hosting(site, strict = false) {
  const active = { ...policy };
  if (strict) {
    active['Content-Security-Policy'] += '; ' + active['Content-Security-Policy-Report-Only'];
    delete active['Content-Security-Policy-Report-Only'];
  }
  const entries = (values) => Object.entries(values).map(([key, value]) => ({ key, value }));
  const cache = (source, value) => ({ source, headers: entries({ 'Cache-Control': value }) });
  return {
    hosting: {
      site,
      public: 'public',
      ignore: ['**/.*', '**/node_modules/**', '**/*.pem', '**/*.map'],
      headers: [
        { source: '**', headers: entries(active) },
        cache('/', 'no-cache'),
        cache('/index.html', 'no-cache'),
        cache('/privacy.html', 'no-cache'),
        cache('/wasm/**', 'no-cache'),
        cache('/assets/**', 'public, max-age=31536000, immutable'),
      ],
    },
  };
}
