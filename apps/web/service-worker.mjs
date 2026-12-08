// The production build embeds this function with its content-addressed asset list.
export function precache(scope, storage, revision, files, integrity = {}) {
  const prefix = 'ruscello:' + scope.registration.scope + ':';
  const name = prefix + revision;
  const root = scope.registration.scope;
  const index = new URL('index.html', root).href;
  const urls = new Set(files.map(path => new URL(path, root).href));

  scope.addEventListener('install', event => {
    event.waitUntil((async () => {
      const cache = await storage.open(name);
      try {
        await cache.addAll(files.map(path => new Request(new URL(path, root), {
          cache: 'reload', integrity: integrity[path],
        })));
      } catch (error) {
        await storage.delete(name);
        throw error;
      }
    })());
  });

  // Let existing tabs finish with their own JS and Wasm before activation.
  scope.addEventListener('activate', event => {
    event.waitUntil((async () => {
      const obsolete = (await storage.keys()).filter(key => key.startsWith(prefix) && key !== name);
      await Promise.all(obsolete.map(key => storage.delete(key)));
      await scope.clients.claim();
    })());
  });

  scope.addEventListener('fetch', event => {
    const { request } = event;
    if (request.method !== 'GET' || !request.url.startsWith(root)) return;
    const target = request.mode === 'navigate' ? index : request.url;
    if (!urls.has(target)) return;
    event.respondWith((async () => {
      const cache = await storage.open(name);
      return (await cache.match(target)) ?? fetch(request);
    })());
  });
}
