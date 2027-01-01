"""Collect free-licence (CC0 / public-domain) photo candidates from Openverse for Satsang.
Writes cand/<theme>-<n>.jpg, cand/<theme>-<n>.json (credit) and a numbered contact sheet cand/sheet-<theme>.jpg.
No people: themes are places, objects and nature; final picks are reviewed by hand."""
import json, os, io, re, time, urllib.request, urllib.parse
from PIL import Image, ImageDraw
THEMES = {'m-climb': 'mountain summit sunrise', 'm-track': 'running track lanes', 'm-road': 'empty road sunrise', 'm-rope': 'climbing rope', 'm-boxing': 'boxing gloves', 'm-notebook': 'notebook pen desk', 'm-storm': 'lighthouse storm waves', 'm-forge': 'blacksmith forge', 'm-steps': 'stone steps mountain', 'm-trail': 'hiking trail mountains', 'm-dawn': 'city sunrise skyline', 'm-tree': 'tree growing on rock', 'h-gym': 'dumbbells gym', 'h-veg': 'fresh vegetables market', 'h-fruit': 'fruit bowl', 'h-water': 'glass of water', 'h-bed': 'bedroom window morning light', 'h-park': 'park path morning', 'h-yoga': 'yoga mat', 'h-cycle': 'bicycle road sunset', 'h-pool': 'swimming pool lanes', 'h-grain': 'lentils beans bowl', 'h-shoes': 'running shoes', 'h-salad': 'salad bowl'}
ALT = {'m-climb': ['mountain summit sunrise', 'rock climbing wall', 'mountaineering glacier'], 'm-track': ['running track lanes', 'athletics track stadium'], 'm-road': ['empty road sunrise', 'long straight road'], 'm-rope': ['climbing rope', 'rope knot close-up'], 'm-boxing': ['boxing gloves', 'boxing ring empty', 'punching bag'], 'm-notebook': ['notebook pen desk', 'open notebook coffee'], 'm-storm': ['lighthouse storm waves', 'stormy sea'], 'm-forge': ['blacksmith forge', 'blacksmith anvil fire'], 'm-steps': ['stone steps mountain', 'stairs climbing hill'], 'm-trail': ['hiking trail mountains', 'mountain path fog'], 'm-dawn': ['city sunrise skyline', 'dawn horizon orange'], 'm-tree': ['tree growing on rock', 'lone tree wind'], 'h-gym': ['dumbbells gym', 'barbell weights gym', 'kettlebell'], 'h-veg': ['fresh vegetables market', 'vegetables wooden table'], 'h-fruit': ['fruit bowl', 'fresh fruit market'], 'h-water': ['glass of water', 'water pouring glass'], 'h-bed': ['bedroom window morning light', 'bed white pillows'], 'h-park': ['park path morning', 'tree lined path park'], 'h-yoga': ['yoga mat', 'yoga studio empty'], 'h-cycle': ['bicycle road sunset', 'bicycle path'], 'h-pool': ['swimming pool lanes', 'empty swimming pool'], 'h-grain': ['lentils beans bowl', 'nuts seeds', 'whole grain bread'], 'h-shoes': ['running shoes', 'sneakers road'], 'h-salad': ['salad bowl', 'healthy breakfast oats']}
WANT = 24   # numbers start at 11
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
    for attempt in range(1):
        try:
            r = json.loads(get("https://api.openverse.org/v1/images/?" + qs))["results"]
            return [{"url": x["url"], "title": x.get("title"), "creator": x.get("creator"), "license": x.get("license"), "license_url": x.get("license_url"), "source": x.get("foreign_landing_url")} for x in r]
        except Exception as e:
            log("openverse fail", q, attempt, e); OV_DEAD[0] = "429" in str(e)
    return []
def commons(q, kind="unrestricted"):
    qs = urllib.parse.urlencode({"action": "query", "format": "json", "generator": "search", "gsrsearch": q + " filetype:bitmap haslicense:" + kind, "gsrnamespace": 6, "gsrlimit": 50,
        "prop": "imageinfo", "iiprop": "url|extmetadata|size", "iiurlwidth": 1600})
    pages = {}
    for attempt in range(2):
        try:
            j = json.loads(get("https://commons.wikimedia.org/w/api.php?" + qs))
            pages = j.get("query", {}).get("pages", {})
            if pages: break
            log("commons empty", q, kind, str(j)[:160])
            if "error" not in j: break
        except Exception as e:
            log("commons failed", q, kind, e)
        time.sleep(6)
    out = []
    for p in pages.values():
        ii = (p.get("imageinfo") or [{}])[0]; md = ii.get("extmetadata", {})
        lic = (md.get("LicenseShortName", {}) or {}).get("value", "")
        l = lic.lower()
        if not (("cc0" in l) or ("public domain" in l) or l.startswith("pd") or (l.startswith("cc by") and "nc" not in l and "nd" not in l)): continue
        artist = re.sub("<[^>]+>", "", (md.get("Artist", {}) or {}).get("value", ""))[:80]
        out.append({"url": ii.get("thumburl") or ii.get("url"), "title": p.get("title"), "creator": artist, "license": lic, "license_url": (md.get("LicenseUrl", {}) or {}).get("value", ""), "source": ii.get("descriptionurl")})
    return out
CAT = {"m-climb":["Mountaineering","Mountain peaks at sunrise"],"m-track":["Running tracks","All-weather running tracks"],"m-road":["Straight roads","Roads at sunrise"],"m-rope":["Climbing ropes","Ropes"],"m-boxing":["Boxing gloves","Boxing rings"],"m-notebook":["Notebooks","Desks"],"m-storm":["Storms at sea","Lighthouses in storms"],"m-forge":["Forges","Blacksmithing"],"m-steps":["Stone stairs","Mountain stairs"],"m-trail":["Hiking trails","Mountain paths"],"m-dawn":["Sunrises over cities","Dawn"],"m-tree":["Solitary trees","Trees on rocks"],
"h-gym":["Dumbbells","Barbells","Kettlebells"],"h-veg":["Vegetables","Vegetable markets"],"h-fruit":["Fruit bowls","Fruit baskets"],"h-water":["Glasses of water","Drinking water"],"h-bed":["Bedrooms","Beds"],"h-park":["Park paths","Tree-lined paths"],"h-yoga":["Yoga mats"],"h-cycle":["Bicycle paths","Parked bicycles"],"h-pool":["Swimming pools","Swimming lanes"],"h-grain":["Lentils","Nuts (food)","Whole grain breads"],"h-shoes":["Running shoes","Sneakers"],"h-salad":["Salads","Porridge"]}
def category(c):
    qs = urllib.parse.urlencode({"action": "query", "format": "json", "generator": "categorymembers", "gcmtitle": "Category:" + c, "gcmtype": "file", "gcmlimit": 60, "prop": "imageinfo", "iiprop": "url|extmetadata|size", "iiurlwidth": 1600})
    try: pages = json.loads(get("https://commons.wikimedia.org/w/api.php?" + qs)).get("query", {}).get("pages", {})
    except Exception as e: log("category failed", c, e); return []
    out = []
    for p in pages.values():
        ii = (p.get("imageinfo") or [{}])[0]; md = ii.get("extmetadata", {}); lic = (md.get("LicenseShortName", {}) or {}).get("value", ""); l = lic.lower()
        if not (("cc0" in l) or ("public domain" in l) or l.startswith("pd") or (l.startswith("cc by") and "nc" not in l and "nd" not in l)): continue
        if not re.search(r"\.jpe?g$", ii.get("url", ""), re.I): continue
        out.append({"url": ii.get("thumburl") or ii.get("url"), "title": p.get("title"), "creator": re.sub("<[^>]+>", "", (md.get("Artist", {}) or {}).get("value", ""))[:80], "license": lic, "license_url": (md.get("LicenseUrl", {}) or {}).get("value", ""), "source": ii.get("descriptionurl")})
    return out
for key, q in THEMES.items():
    n = 10
    while os.path.exists(f"cand/{key}-{n+1}.jpg"): n += 1
    if n >= 18 or key not in ALT:
        log(key, "enough", n); continue
    have = set()
    for i in range(1, n + 1):
        try: have.add(json.load(open(f"cand/{key}-{i}.json")).get("source"))
        except Exception: pass
    res = []
    for q2 in ALT[key]:
        res += openverse(q2); time.sleep(9)
    for c in CAT.get(key, []):
        x = category(c); log("category", c, len(x)); res += x[:16]; time.sleep(1)
    if len(res) < 14:
        for q2 in ALT[key]: x = commons(q2, "unrestricted") + commons(q2, "attribution"); log("search", q2, len(x)); res += x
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
    log(key, n, "from", len(res)); time.sleep(1)
