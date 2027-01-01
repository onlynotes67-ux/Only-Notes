// Onlynotes offline support. Change the number after "app-" to force a fresh copy.
const APP = "app-1", PAPERS = "papers-1";
const SHELL = ["./", "Onlynotes.html", "index.html", "manifest.webmanifest", "apple-touch-icon.png",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js"];
const LIBS = ["cdn.jsdelivr.net", "cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", e => {
  // One missing file must not stop the others from being saved.
  e.waitUntil(caches.open(APP).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== APP && n !== PAPERS).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});

async function save(name, key, res){
  if (res.ok || res.type === "opaque") (await caches.open(name)).put(key, res.clone());
  return res;
}
// Paper files: once opened, keep them. The sign-in token in the address changes, so ignore it.
async function paper(url){
  const key = url.origin + url.pathname;
  const hit = await caches.match(key);
  if (hit) return hit;
  return save(PAPERS, key, await fetch(url.href, {mode: "cors", credentials: "omit"}));
}
// Pages: newest copy when online, saved copy when offline.
async function page(req){
  try { return await save(APP, req, await fetch(req)); }
  catch (err) { return (await caches.match(req, {ignoreSearch: true})) || (await caches.match("./")) || Response.error(); }
}
// Libraries and icons: answer from the saved copy, refresh it quietly.
async function asset(req){
  const hit = await caches.match(req);
  const net = fetch(req).then(r => save(APP, req, r));
  if (hit) { net.catch(() => {}); return hit; }
  return net;
}
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (url.pathname.includes("/storage/v1/object/sign/")) e.respondWith(paper(url));
  else if (req.mode === "navigate" && url.origin === location.origin) e.respondWith(page(req));
  else if (url.origin === location.origin || LIBS.includes(url.hostname)) e.respondWith(asset(req));
  // Everything else (the database, sign-in) always goes to the internet.
});
