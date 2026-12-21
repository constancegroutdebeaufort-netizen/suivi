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
(docs / "index.html").write_text(html, encoding="utf-8")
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
