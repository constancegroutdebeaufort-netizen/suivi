"""Construit docs/ (version GitHub Pages installable sur l'écran d'accueil) à partir de index.html."""
from pathlib import Path
root = Path(__file__).resolve().parent.parent
html = (root / "index.html").read_text(encoding="utf-8")
meta = """<meta name="theme-color" content="#8a2a52">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Neuf lunes">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="icon" href="icon-192.png">
<link rel="manifest" href="manifest.webmanifest">
"""
html = html.replace("<title>Neuf lunes</title>", "<title>Neuf lunes</title>\n" + meta, 1)
docs = root / "docs"; docs.mkdir(exist_ok=True)
html = html.replace("</body>", """<script>if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{})</script>
</body>""", 1)
(docs / "index.html").write_text(html, encoding="utf-8")
import hashlib
ver = hashlib.sha1(html.encode("utf-8")).hexdigest()[:10]
(docs / "sw.js").write_text("""// Mode hors connexion : la page s'affiche depuis le cache quand il n'y a pas de réseau.
const C='neuflunes-%s';
const CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 if(u.origin===location.origin){e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./index.html'))));return}
 if(/fonts\\.(googleapis|gstatic)\\.com$/.test(u.hostname)){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res})))}
});
""" % ver, encoding="utf-8")
(docs / "manifest.webmanifest").write_text("""{
  "name": "Neuf lunes",
  "short_name": "Neuf lunes",
  "lang": "fr",
  "start_url": "./",
  "scope": "./",
  "display": "standalone",
  "background_color": "#8a2a52",
  "theme_color": "#8a2a52",
  "icons": [
    {"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
    {"src": "icon-512.png", "sizes": "512x512", "type": "image/png"}
  ]
}
""", encoding="utf-8")
(docs / ".nojekyll").write_text("", encoding="utf-8")
print("docs/ à jour")
