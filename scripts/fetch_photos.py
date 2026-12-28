"""Collect free-licence (CC0 / public-domain) photo candidates from Openverse for Satsang.
Writes cand/<theme>-<n>.jpg, cand/<theme>-<n>.json (credit) and a numbered contact sheet cand/sheet-<theme>.jpg.
No people: themes are places, objects and nature; final picks are reviewed by hand."""
import json, os, io, re, time, urllib.request, urllib.parse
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

# Shorter, alternative searches for themes where the first search found little
ALT = {
  "b-laptop": ["laptop desk", "computer keyboard"], "b-rocket": ["rocket launch", "Falcon 9 launch", "Saturn V launch"],
  "b-car": ["vintage car", "car assembly line"], "b-store": ["supermarket", "grocery store aisle"],
  "b-track": ["running track", "athletics track"], "b-chart": ["stock exchange building", "Wall Street"],
  "b-mumbai": ["Mumbai skyline", "Marine Drive Mumbai"], "b-bridge": ["suspension bridge", "bridge night"],
  "b-candy": ["chocolate", "chocolate box"], "b-copper": ["copper wire", "copper metal"],
  "b-road": ["highway night", "road mountains"], "b-library": ["library books", "library interior"],
  "b-steel": ["steel mill", "blast furnace"], "b-city": ["New York skyline night", "city night lights"], "b-sky": ["skyscraper", "Manhattan skyscrapers"],
  "s-himalaya": ["Himalaya", "Everest mountain", "Himalayas snow"], "s-sunrise": ["sunrise lake", "sunrise mist"],
  "s-forest": ["forest path", "forest sunlight"], "s-lotus": ["Nelumbo nucifera", "lotus flower"],
  "s-river": ["Ganges Varanasi", "river sunrise"], "s-lamp": ["diya lamp", "oil lamp"],
  "s-stars": ["Milky Way", "night sky stars"], "s-monastery": ["Buddhist monastery", "monastery Ladakh"],
  "s-mosque": ["mosque", "mosque interior"], "s-desert": ["sand dunes", "desert sunset"],
  "s-ocean": ["ocean horizon", "sea sunset"], "s-candle": ["candle flame", "candles"],
  "s-zen": ["zen garden", "Japanese rock garden"], "s-waterfall": ["waterfall"],
}
WANT = 10
os.makedirs("cand", exist_ok=True)
UA = {"User-Agent": "SatsangPhotoBot/1.1 (https://github.com/himalayabharti555/satsang; personal app)"}
LOG = open("cand/log.txt", "a")
def log(*a):
    print(*a); print(*a, file=LOG); LOG.flush()
def get(url, timeout=30):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read()
OV_DEAD = [False]
def openverse(q, lic="cc0,pdm,by"):
    if OV_DEAD[0]: return []
    qs = urllib.parse.urlencode({"q": q, "license": lic, "page_size": 20, "mature": "false"})
    for attempt in range(2):
        try:
            r = json.loads(get("https://api.openverse.org/v1/images/?" + qs))["results"]
            return [{"url": x["url"], "title": x.get("title"), "creator": x.get("creator"), "license": x.get("license"), "license_url": x.get("license_url"), "source": x.get("foreign_landing_url")} for x in r]
        except Exception as e:
            log("openverse fail", q, attempt, e); time.sleep(6)
    OV_DEAD[0] = True; return []
def commons(q, kind="unrestricted"):
    qs = urllib.parse.urlencode({"action": "query", "format": "json", "generator": "search", "gsrsearch": q + " filetype:bitmap haslicense:" + kind, "gsrnamespace": 6, "gsrlimit": 50,
        "prop": "imageinfo", "iiprop": "url|extmetadata|size", "iiurlwidth": 1600})
    pages = {}
    for attempt in range(5):
        try:
            j = json.loads(get("https://commons.wikimedia.org/w/api.php?" + qs))
            pages = j.get("query", {}).get("pages", {})
            if pages: break
            log("commons empty", q, kind, str(j)[:160])
            if "error" not in j: break
        except Exception as e:
            log("commons failed", q, kind, e)
        time.sleep(20 * (attempt + 1))
    out = []
    for p in pages.values():
        ii = (p.get("imageinfo") or [{}])[0]; md = ii.get("extmetadata", {})
        lic = (md.get("LicenseShortName", {}) or {}).get("value", "")
        l = lic.lower()
        if not (("cc0" in l) or ("public domain" in l) or l.startswith("pd") or (l.startswith("cc by") and "sa" not in l and "nc" not in l and "nd" not in l)): continue
        artist = re.sub("<[^>]+>", "", (md.get("Artist", {}) or {}).get("value", ""))[:80]
        out.append({"url": ii.get("thumburl") or ii.get("url"), "title": p.get("title"), "creator": artist, "license": lic, "license_url": (md.get("LicenseUrl", {}) or {}).get("value", ""), "source": ii.get("descriptionurl")})
    return out
for key, q in THEMES.items():
    n = 0
    while os.path.exists(f"cand/{key}-{n+1}.jpg"): n += 1
    if n >= 6 or key not in ALT:
        log(key, "enough", n); continue
    have = set()
    for i in range(1, n + 1):
        try: have.add(json.load(open(f"cand/{key}-{i}.json")).get("source"))
        except Exception: pass
    res = []
    for q2 in ALT[key]:
        for kind in ("unrestricted", "attribution"):
            res += commons(q2, kind); time.sleep(1)
    seen = set(have); res = [r for r in res if not (r["source"] in seen or seen.add(r["source"]))]
    thumbs, start = [], n
    for r in res:
        if n >= WANT: break
        try:
            im = Image.open(io.BytesIO(get(r["url"], 40))).convert("RGB")
        except Exception as e:
            log("img fail", key, e); time.sleep(2); continue
        w, h = im.size; time.sleep(0.6)
        if min(w, h) < 600: continue
        tw, th = 1080, 1440
        s2 = max(tw / w, th / h); im = im.resize((round(w * s2), round(h * s2)), Image.LANCZOS)
        L = (im.width - tw) // 2; T = (im.height - th) // 2; im = im.crop((L, T, L + tw, T + th))
        n += 1
        im.save(f"cand/{key}-{n}.jpg", quality=76)
        json.dump({k: r.get(k) for k in ("title", "creator", "license", "license_url", "source")}, open(f"cand/{key}-{n}.json", "w"))
        t = im.resize((180, 240)); d = ImageDraw.Draw(t); d.rectangle([0, 0, 30, 22], fill="black"); d.text((6, 4), str(n), fill="white"); thumbs.append(t)
    if thumbs:
        cols = 5; rows = (len(thumbs) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * 180, rows * 240), "white")
        for i, t in enumerate(thumbs): sheet.paste(t, ((i % cols) * 180, (i // cols) * 240))
        sheet.save(f"cand/sheet-{key}-more.jpg", quality=80)
    log(key, n, "from", len(res)); time.sleep(3)
