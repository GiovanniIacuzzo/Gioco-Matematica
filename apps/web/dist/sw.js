(function precache(scope, storage, revision, files, integrity = {}) {
  const prefix = "ruscello:" + scope.registration.scope + ":";
  const name = prefix + revision;
  const root = scope.registration.scope;
  const index = new URL("index.html", root).href;
  const urls = new Set(files.map((path) => new URL(path, root).href));
  scope.addEventListener("install", (event) => {
    event.waitUntil((async () => {
      const cache = await storage.open(name);
      try {
        await cache.addAll(files.map((path) => new Request(new URL(path, root), {
          cache: "reload",
          integrity: integrity[path]
        })));
      } catch (error) {
        await storage.delete(name);
        throw error;
      }
    })());
  });
  scope.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
      const obsolete = (await storage.keys()).filter((key) => key.startsWith(prefix) && key !== name);
      await Promise.all(obsolete.map((key) => storage.delete(key)));
      await scope.clients.claim();
    })());
  });
  scope.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET" || !request.url.startsWith(root)) return;
    const target = request.mode === "navigate" ? index : request.url;
    if (!urls.has(target)) return;
    event.respondWith((async () => {
      const cache = await storage.open(name);
      return await cache.match(target) ?? fetch(request);
    })());
  });
})(self,caches,"d33496b519e863aea630",["index.html","manifest.webmanifest","icons/cup-192.png","icons/cup-512.png","wasm/a5a60fdb6480a2b89909/ruscello.js","wasm/a5a60fdb6480a2b89909/ruscello.wasm","wasm/a5a60fdb6480a2b89909/marble.js","wasm/a5a60fdb6480a2b89909/marble.wasm","assets/contest-Des1uqyo.js","assets/index-CHI7kMMq.css","assets/index-yII5OqJD.js","assets/main-1Pp6OS9i.css","assets/main-BRORbnAp.css","assets/main-Da2Tf1pG.js","assets/main-DqijFdNX.js","assets/main-T9feFyjj.css","assets/main-eSL86PT5.js","assets/phone-5TFjrVhi.js","assets/phone-D3hKqqj-.css"],{"index.html":"sha256-39ClfHumPQY/MlqZZJlhEeombtlWyS/LNtYZKJ71pHw=","manifest.webmanifest":"sha256-tp+BaVvdu5e6fWGA3B1BJw25azRfUFAyBd0YPXTIBgs=","icons/cup-192.png":"sha256-wNLAE3qcIlca2g7buCxdKHWW5cIgYVmRreWPnQ8GBgE=","icons/cup-512.png":"sha256-fuCImW5BDW54NmS4IKMqY9UtiaZaWpD0TTyrVMuSkgs=","wasm/a5a60fdb6480a2b89909/ruscello.js":"sha256-5cuMYRQ73Lt4c2cLeIQbouwPf1CFojOQYxYRU657Mt4=","wasm/a5a60fdb6480a2b89909/ruscello.wasm":"sha256-lW/Y/zPO45DsPRdLQ8slWM+MAk59kzwr1rJ3BDR5gwg=","wasm/a5a60fdb6480a2b89909/marble.js":"sha256-DUiAY9CWXwAeNeEojzs4HUPLhuGQusnD++6FwlGE4EY=","wasm/a5a60fdb6480a2b89909/marble.wasm":"sha256-ywYQmHPZRgmvmFW/vmL9K7vAmMXIqPyhios/VXd9Xt8=","assets/contest-Des1uqyo.js":"sha256-CAF8708COy1G4KyXvlfz9hAfai5jcEApRldhfsSPH/A=","assets/index-CHI7kMMq.css":"sha256-MGutKQkf7NPIPW+5IsF6yioKqBoQqPiedmAO5kkFUfU=","assets/index-yII5OqJD.js":"sha256-8VDpM6tkOtsEpcYOcv/54BQxiWq349WMUqZjzmygTro=","assets/main-1Pp6OS9i.css":"sha256-gYtyrBnKryLqla2yP343t0v3sh6tx6aBQy4ekQD8nBw=","assets/main-BRORbnAp.css":"sha256-Vvesq2l+KIft7+/AF/hnM+WyVq1l18yACl0zq+UJl20=","assets/main-Da2Tf1pG.js":"sha256-q6usCAn77ufs2PaswMhvHVwcsDu9EXOqwEMQ8mRox0E=","assets/main-DqijFdNX.js":"sha256-wNT89ZbX78I1alkr5SJqCY0cTzvEOZwjgRAQTEjeVYs=","assets/main-T9feFyjj.css":"sha256-g7WNTXX7fYin/2Q/WwMuYkovKeTuumZXpk3VPqTLNAQ=","assets/main-eSL86PT5.js":"sha256-ACe69ADVzEY6rE3M7vs+xvKcWbbzEOz44O7a5QCAPCU=","assets/phone-5TFjrVhi.js":"sha256-WobdgGdOc0tm70japbDYMv+bbu3f7eYpzk5TlLFfH8o=","assets/phone-D3hKqqj-.css":"sha256-ugWGm8GTv0ZFL5cdEMGNFFtAU3enlYgxHP2clR3PgCs="});
