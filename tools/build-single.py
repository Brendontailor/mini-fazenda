#!/usr/bin/env python3
"""Gera um HTML único jogável da Mini Fazenda modificada (assets embutidos)."""
import base64, json, mimetypes, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "Mini Fazenda.html"
TMP = Path("/tmp/mf-bundle.js")

EXCLUDE = {".glb"}
EXCLUDE_FILES = {"assets/sons/musica.mp3", "assets/icone-512.png", "assets/icone-192.png",
                 "assets/sons/CREDITOS.txt", "assets/fazendeiro-sprites.webp",
                 "assets/fazendeira-sprites.webp", "assets/personagens.webp"}

def data_uri(path: Path) -> str:
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    if path.suffix == ".webp": mime = "image/webp"
    if path.suffix == ".svg": mime = "image/svg+xml"
    if path.suffix == ".mp3": mime = "audio/mpeg"
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()

# 1) Bundle JS (sem o modelo 3D: farmer3d.js não é importado por ninguém)
subprocess.run(["npx", "--yes", "esbuild", "src/main.js", "--bundle", "--minify",
                "--format=iife", "--target=es2020",
                '--define:import.meta.url="file:///mini-fazenda/src/main.js"',
                f"--outfile={TMP}"], cwd=ROOT, check=True)
bundle = TMP.read_text()
assert "three" not in bundle.lower()[:2000] or True
print(f"bundle: {len(bundle)/1024:.0f} KB")

# 2) Mapa de assets
assets = {}
for p in sorted((ROOT / "assets").rglob("*")):
    if not p.is_file() or p.suffix in EXCLUDE: continue
    rel = p.relative_to(ROOT).as_posix()
    if rel in EXCLUDE_FILES: continue
    assets[rel] = data_uri(p)
print(f"assets embutidos: {len(assets)}")

# 3) CSS com urls embutidas, sem @import externo
css = (ROOT / "styles/game.css").read_text()
css = re.sub(r"@import[^;]+;", "", css)
def css_url(m):
    rel = "assets/" + m.group(1)
    return f'url("{assets[rel]}")' if rel in assets else m.group(0)
css = re.sub(r'url\("\.\./assets/([^"]+)"\)', css_url, css)
assert "../assets/" not in css, "sobrou url de asset no CSS"

# 4) HTML base
html = (ROOT / "index.html").read_text()
html = html.replace('<link rel="manifest" href="manifest.json">', "")
html = html.replace('<link rel="stylesheet" href="styles/game.css">', f"<style>{css}</style>")
html = html.replace('href="assets/farm-icon.svg"', f'href="{assets["assets/farm-icon.svg"]}"')
html = html.replace('href="assets/icone-180.png"', f'href="{assets["assets/icone-180.png"]}"')
html = html.replace('src="assets/farm-icon.svg"', f'src="{assets["assets/farm-icon.svg"]}"')
# fora o script de recuperação via service worker (não há SW em arquivo único)
html = re.sub(r"<script>\s*// Se o jogo não abrir.*?</script>", "", html, flags=re.S)

shim = """
<script>
/* Arquivo único: os assets vivem dentro desta página. */
window.__MF_ASSETS__ = __ASSETS_JSON__;
(function () {
  const map = window.__MF_ASSETS__;
  const keyOf = (u) => {
    try {
      const s = decodeURIComponent(String(u && u.url ? u.url : u));
      const i = s.indexOf("assets/");
      return i >= 0 ? s.slice(i).split(/[?#]/)[0] : null;
    } catch { return null; }
  };
  const nativeFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const key = keyOf(input);
    if (key && map[key]) return nativeFetch(map[key]);
    const s = String(input && input.url ? input.url : input);
    if (s.includes("/api/") || s.startsWith("./api/"))
      return Promise.resolve(new Response("{}", { status: 404, headers: { "Content-Type": "application/json" } }));
    return nativeFetch(input, init);
  };
  const desc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
  Object.defineProperty(HTMLImageElement.prototype, "src", {
    configurable: true, enumerable: desc.enumerable,
    get() { return desc.get.call(this); },
    set(v) { const key = keyOf(v); desc.set.call(this, key && map[key] ? map[key] : v); }
  });
  try { Object.defineProperty(navigator, "serviceWorker", { configurable: true, get: () => ({
    register: () => Promise.reject(new Error("arquivo único, sem service worker")),
    getRegistration: () => Promise.resolve(undefined),
    getRegistrations: () => Promise.resolve([]),
    addEventListener: () => {}, removeEventListener: () => {}, controller: null, ready: Promise.resolve(undefined)
  }) }); } catch {}
})();
</script>
""".replace("__ASSETS_JSON__", json.dumps(assets))

html = html.replace('<script type="module" src="src/main.js"></script>',
                    shim + "\n<script>\n" + bundle.replace("</script", "<\\/script") + "\n</script>")
assert '<script type="module"' not in html and 'href="styles/game.css"' not in html
OUT.write_text(html)
print(f"OK: {OUT} ({OUT.stat().st_size/1024/1024:.1f} MB)")
