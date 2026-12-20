const V = "onlynotes-v1", CDN = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js";
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => Promise.all(["./", "Onlynotes.html", "manifest.webmanifest", CDN].map(u => c.add(u).catch(() => {}))))); self.skipWaiting(); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.pathname.includes("/storage/v1/object/sign/")) {
    const key = u.origin + u.pathname;
    e.respondWith(caches.open(V).then(async c => { const hit = await c.match(key); if (hit) return hit; const res = await fetch(r); if (res.ok || res.type === "opaque") c.put(key, res.clone()); return res; }));
    return;
  }
  if (u.origin === location.origin || u.hostname === "cdn.jsdelivr.net") {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); } return res; }).catch(() => caches.match(r).then(h => h || caches.match("Onlynotes.html"))));
  }
});
