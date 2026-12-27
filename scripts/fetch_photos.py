"""Collect free-licence (CC0 / public-domain) photo candidates from Openverse for Satsang.
Writes cand/<theme>-<n>.jpg, cand/<theme>-<n>.json (credit) and a numbered contact sheet cand/sheet-<theme>.jpg.
No people: themes are places, objects and nature; final picks are reviewed by hand."""
import json, os, io, time, urllib.request, urllib.parse
from PIL import Image, ImageDraw
THEMES = {
  "b-city": "city skyline night", "b-sky": "skyscrapers looking up", "b-desk": "minimal desk notebook",
  "b-steel": "steel mill molten metal", "b-road": "highway night long exposure", "b-port": "container port cranes",
  "b-copper": "copper wire coil", "b-library": "old library books", "b-news": "newspaper stack",
  "b-omaha": "Omaha Nebraska skyline", "b-laptop": "laptop minimal white desk", "b-rocket": "rocket launch night",
  "b-warehouse": "warehouse boxes shelves", "b-chip": "computer chip circuit board", "b-oil": "oil refinery night",
  "b-car": "vintage car factory assembly", "b-store": "supermarket aisle", "b-track": "running track stadium",
  "b-chart": "stock market chart screen", "b-coins": "gold coins", "b-plane": "airplane wing clouds",
  "b-mumbai": "Mumbai skyline night", "b-bridge": "suspension bridge", "b-candy": "chocolate truffles box",
  "s-himalaya": "himalaya mountains snow", "s-sunrise": "sunrise over lake mist", "s-forest": "forest path morning light",
  "s-lotus": "lotus flower pond", "s-river": "river dawn boats india", "s-lamp": "oil lamp flame diya",
  "s-temple": "ancient stone temple india", "s-stars": "milky way night sky", "s-monastery": "buddhist monastery mountains",
  "s-buddha": "stone buddha statue", "s-church": "cathedral interior light", "s-mosque": "mosque architecture",
  "s-desert": "desert dunes sunset", "s-ocean": "calm ocean horizon", "s-candle": "candles dark",
  "s-banyan": "banyan tree", "s-zen": "zen garden stones", "s-waterfall": "waterfall forest",
}
os.makedirs("cand", exist_ok=True)
UA = {"User-Agent": "SatsangPhotoBot/1.0 (github.com/himalayabharti555/satsang)"}
def get(url, timeout=30):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read()
for key, q in THEMES.items():
    qs = urllib.parse.urlencode({"q": q, "license": "cc0,pdm", "page_size": 20, "mature": "false"})
    try:
        res = json.loads(get("https://api.openverse.org/v1/images/?" + qs))["results"]
    except Exception as e:
        print(key, "search failed", e); time.sleep(5); continue
    thumbs, n = [], 0
    for r in res:
        if n >= 10: break
        try:
            im = Image.open(io.BytesIO(get(r["url"], 40))).convert("RGB")
        except Exception:
            continue
        w, h = im.size
        if min(w, h) < 600: continue
        tw, th = 1080, 1440
        s = max(tw / w, th / h); im = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
        L = (im.width - tw) // 2; T = (im.height - th) // 2; im = im.crop((L, T, L + tw, T + th))
        n += 1
        im.save(f"cand/{key}-{n}.jpg", quality=76)
        json.dump({"title": r.get("title"), "creator": r.get("creator"), "license": r.get("license"), "license_url": r.get("license_url"), "source": r.get("foreign_landing_url")}, open(f"cand/{key}-{n}.json", "w"))
        t = im.resize((180, 240)); d = ImageDraw.Draw(t); d.rectangle([0, 0, 30, 22], fill="black"); d.text((6, 4), str(n), fill="white"); thumbs.append(t)
    if thumbs:
        cols = 5; rows = (len(thumbs) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * 180, rows * 240), "white")
        for i, t in enumerate(thumbs): sheet.paste(t, ((i % cols) * 180, (i // cols) * 240))
        sheet.save(f"cand/sheet-{key}.jpg", quality=80)
    print(key, n); time.sleep(1.5)
