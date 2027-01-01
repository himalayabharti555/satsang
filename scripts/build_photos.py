"""Hand-picked photos: cand/ -> img/, photos.js and credits.html. Run after adding to PICKS."""
import json, os, shutil, html
PICKS = {
 "b-candy":"1 9","b-chip":"1 2 5 6 7","b-city":"1 2 3 4 5 6","b-coins":"1 2 3 19","b-copper":"2","b-desk":"2 3 6 7 8",
 "b-library":"1 2 3 5 6","b-news":"3 4 5 6 8","b-oil":"1 2 5","b-omaha":"1 3 5","b-plane":"2 6 7 10","b-port":"2 6 8 10",
 "b-road":"1 3 4 5 8 9","b-sky":"1 3 4 5","b-steel":"4 8 14","b-chart":"1 2 3 5 9 10","b-laptop":"1 3 7 8",
 "b-mumbai":"1 2 6 7 8 9","b-rocket":"1 2 4 5 6 7 9","b-store":"5 7 8 10","b-track":"4 6 7 8",
 "s-banyan":"2 4 5 7 10","s-buddha":"1 4 5 8 10","s-church":"1 2 3 6 9 10","s-sunrise":"1 2 3 4 5 6 7 8 9 10","s-temple":"1 2 5 7 9 10",
 "s-desert":"3 4 5 6 8 9 10","s-himalaya":"2 3 4 5 6 7 8 9 10","s-lamp":"1 11 15 16 19 21","s-lotus":"2 9 12","s-monastery":"5 6 7 11 14 16",
 "b-bridge":"11 13 17 18 20","s-candle":"11 16 18 21 22","s-flower":"13 14 15 19 20 21 22","s-forest":"11 13 14 18 19 20 21 22",
 "s-lake":"13 14 15 16 17 18 19 20 22","s-moon":"13 15 17 19 22","s-river":"12 13 14 16 17 18 19 21 22","s-waterfall":"11 12 13 19",
 "b-chess":"12 14 18 21","b-clock":"12 15","b-coffee":"11 15 17 19 21","b-farm":"14 17 20","b-harbour":"20 21","b-ship":"15","b-solar":"12 19 22",
 "b-stairs":"11 13 14 16 17 22","b-train":"11 13 17 19","s-cloud":"13 15 19","s-rain":"15 16 17 18 19 22","s-stupa":"11 12 13 14",
 "m-dawn":"12 14 16 17 18 19 21 22 23 24","m-tree":"11 12 13 16 17 18 19 20","m-storm":"12 13 14 15 17 18 19 20 21","m-trail":"13 15 16 17 20 22",
 "m-notebook":"11 12 13 14 16 20 22 23 24","m-forge":"15 16 23","m-boxing":"13",
 "h-gym":"11 14 15 16 19 23","h-cycle":"13 17 19 20","h-fruit":"12 13 17","h-grain":"13 16 23","h-park":"11 12 14 18 19 20 22","h-pool":"11","h-salad":"22 23 24",
 "h-veg":"15 19 23","h-water":"14 18 22","h-yoga":"12 20 22","h-shoes":"22 23",
 "m-climb":"11 12 13 14 16 17 19 20 21 22 24","m-track":"11 12 13","m-road":"11 14 17 18 20 21 22 23",
 "s-mosque":"1 4 5 8 9 10","s-ocean":"1 2 3 4 5 6 7 10","s-stars":"4 5 11 12 14 16 17 18 20 21","s-zen":"1 2 3 6 9 10",
}
os.makedirs("img", exist_ok=True)
C = json.load(open("img/credits.json")) if os.path.exists("img/credits.json") else {}
out = {}
for t, ns in PICKS.items():
    for n in ns.split():
        f = f"{t}-{n}.jpg"
        if not os.path.exists("img/"+f):
            shutil.copy("cand/"+f, "img/"+f); C[f] = json.load(open(f"cand/{t}-{n}.json"))
        out.setdefault(t, []).append(f)
json.dump(C, open("img/credits.json", "w"), indent=0, ensure_ascii=False)
open("photos.js", "w").write("const PHOTOS=" + json.dumps(out, separators=(",", ":")) + ";\n")
e = lambda s: html.escape(str(s or ""))
def link(u, t): return f'<a href="{e(u)}" rel="noopener">{e(t)}</a>' if str(u or "").startswith("http") else e(t)
rows = ""
for t in out:
    for f in out[t]:
        c = C[f]; lic = str(c.get("license") or ""); lic = {"by":"CC BY","cc0":"CC0","pdm":"Public domain"}.get(lic, lic)
        title = str(c.get("title") or "Untitled").replace("File:", "")
        rows += f'<li><img src="img/{f}" loading="lazy" alt=""><span>{link(c.get("source"), title)}<br>{e(c.get("creator") or "Unknown author")} · {link(c.get("license_url"), lic)}</span></li>\n'
open("credits.html", "w").write(f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Satsang photo credits</title>
<style>body{{font:15px/1.5 system-ui,sans-serif;max-width:640px;margin:0 auto;padding:24px 16px;background:#fbf7ef;color:#1b1a17}}ul{{list-style:none;padding:0}}li{{display:flex;gap:12px;margin:0 0 14px;overflow-wrap:anywhere}}img{{width:54px;height:72px;object-fit:cover;border-radius:6px;flex:none}}a{{color:inherit}}</style>
<p><a href="./">← Satsang</a></p><h1>Photo credits</h1><p>Free-licence photos, cropped and resized to fit the reels. The illustrated covers were drawn for Satsang.</p><ul>
{rows}</ul></html>''')
print(sum(map(len, out.values())), "photos,", len(out), "themes")
