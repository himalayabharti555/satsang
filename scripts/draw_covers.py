import math,random
W,H=1080,1920
K="#17120f"
def wrap(defs,body): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs>{defs}</defs><g stroke-linejoin="round" stroke-linecap="round">{body}</g></svg>'
def P(d,f="none",s=K,w=9,x=""): return f'<path d="{d}" fill="{f}" stroke="{s}" stroke-width="{w}" {x}/>'
def R(x,y,w,h,f,r=0,s=K,sw=9,x_=""): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}" stroke="{s}" stroke-width="{sw}" {x_}/>'
def C(x,y,r,f,s=K,w=9,x_=""): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}" stroke="{s}" stroke-width="{w}" {x_}/>'
def E(x,y,a,b,f,s=K,w=9,x_=""): return f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{f}" stroke="{s}" stroke-width="{w}" {x_}/>'
def L(x1,y1,x2,y2,s=K,w=9,x_=""): return f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{s}" stroke-width="{w}" {x_}/>'
def G(t,b): return f'<g transform="{t}">{b}</g>'
def dots(id,c,o=.25): return f'<pattern id="{id}" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="13" cy="13" r="5" fill="{c}" opacity="{o}"/></pattern>'
def rays(cx,cy,c,n=18,o=.5,r=2200):
    s=""
    for i in range(n):
        a=2*math.pi*i/n;b=a+math.pi/n
        s+=f'<path d="M{cx} {cy}L{cx+r*math.cos(a):.0f} {cy+r*math.sin(a):.0f}L{cx+r*math.cos(b):.0f} {cy+r*math.sin(b):.0f}Z" fill="{c}" opacity="{o}"/>'
    return s
N="none"
out={}
# ---------- 1. Newspapers, cola, chocolates
b=R(0,0,W,H,"#f0a63a",0,N,0)+rays(540,620,"#f7bf5f",20,.75)+R(0,0,W,1080,"url(#d)",0,N,0)
# window-less wall clock-free; desk
b+=R(-20,1040,1120,900,"#7a3b1d",0)+R(-20,1040,1120,56,"#9c5128",0)
for y in(1190,1330,1490,1660): b+=P(f"M-10 {y}C300 {y-26} 700 {y+30} 1100 {y-6}",N,"#5f2b13",6)
# newspaper stack
def paper(x,y,w,h,c): 
    return P(f"M{x} {y+h/2}Q{x-20} {y+h/2} {x} {y}L{x+w} {y}L{x+w} {y+h}L{x} {y+h}Q{x-24} {y+h/2} {x} {y}Z",c)+L(x+30,y+h*.36,x+w-10,y+h*.36,"#b9ab8e",4)+L(x+30,y+h*.68,x+w-10,y+h*.68,"#b9ab8e",4)
st=""
random.seed(3)
for i in range(7): st+=paper(190+random.randint(-14,14),986-i*56,400,56,["#f6ecd6","#eadcbc","#fff6e3"][i%3])
# top folded paper, in perspective
st+=P("M196 650L268 520L650 520L596 650Z","#fff8ea")
st+=P("M262 545L632 545L622 570L250 570Z","#2a2320",K,3)
st+=P("M242 588L410 588L396 634L218 634Z","#cdbf9f",K,4)
for i in range(3): st+=L(436-i*5,592+i*19,606-i*8,592+i*19,"#8d8066",6)
b+=st
# cola glass
g=P("M640 470L840 470L812 1064L668 1064Z","#fff3dc",K,10,'opacity=".95"')
g+=P("M646 560L834 560L814 1050L670 1050Z","#4a1a10",K,0)+P("M646 560L834 560L829 640Q740 610 650 650Z","#7a2f1a",N,0)
g+=G("rotate(-14 700 610)",R(668,570,66,62,"#e8b48a",10,K,6))+G("rotate(18 780 620)",R(748,580,62,58,"#f1c9a4",10,K,6))
for x,y,r in((700,740,9),(770,800,7),(720,880,10),(785,900,8),(742,960,6),(700,1000,7)): g+=C(x,y,r,"#b8683f",N,0)
g+=P("M664 700L684 1020",N,"#fff",12,'opacity=".55"')
g+=P("M640 470L840 470L812 1064L668 1064Z",N,K,10)+E(740,470,100,20,"#fff3dc",K,9)
g+=P("M770 610L826 300L900 270",N,K,34)+P("M770 610L826 300L900 270",N,"#e23b2e",18)+P("M790 500L796 466M808 400L814 366M826 300L900 270",N,"#fff",18,'stroke-dasharray="26 34"')
b+=g
# chocolate box
cb=P("M250 1100L830 1100L900 1300L180 1300Z","#c81f2f")+P("M280 1120L800 1120L850 1262L230 1262Z","#fbe3c0")
cols=["#5a2a16","#7b3f20","#3d1b0e","#8d4c27"]
for r in range(2):
    for c in range(5):
        x=(330+c*105)-r*(18-c*9)+0; y=1152+r*66
        x=330+c*105+(c-2)*r*12
        cb+=E(x,y+10,42,25,"#f3c892",K,5)+E(x,y,33,24,cols[(c+r*2)%4],K,6)+P(f"M{x-16} {y-6}q8 -10 16 0t16 0",N,"#e9c9a0",5)
cb+=P("M180 1300L900 1300L892 1356L188 1356Z","#96121f")
b+=cb
out["buffett"]=wrap(dots("d","#c97718",.45),b)
# ---------- 2. Garage bench, half-built computer
b=R(0,0,W,H,"#12343b",0,N,0)
for i in range(9): b+=L(0,130+i*112,W,130+i*112,"#0c262c",6)
# pegboard tools
b+=R(130,250,360,330,"#1f525b",14)+"".join(C(165+i*42,285+j*44,4,"#0c262c",N,0) for i in range(8) for j in range(7))
b+=P("M200 300L200 460",N,K,30)+P("M200 300L200 460",N,"#d9a441",14)+P("M160 290L246 290L246 326L160 326Z","#a9b7ba")
b+=P("M290 306L290 400",N,K,20)+P("M290 306L290 400",N,"#c3cfd1",7)+R(270,396,40,96,"#e2512f",14)
b+=P("M360 320a34 34 0 1 1 40 0L400 500L360 500Z","#a9b7ba")+P("M368 300l12 18 12 -18 0 -30 -24 0Z","#1f525b",K,6)
# window with moon
b+=R(640,240,300,270,"#0a1d3a",10,K,14)+C(840,330,46,"#ffe9a8",N,0)+C(820,318,40,"#0a1d3a",N,0)
for x,y in((690,300),(730,420),(880,450),(700,470),(780,290)): b+=C(x,y,5,"#ffe9a8",N,0)
b+=L(790,240,790,510,K,10)+L(640,375,940,375,K,10)
# lamp + light cone
b+=P("M540 -10L540 190",N,K,10)+'<path d="M450 300L630 300L1010 1090L70 1090Z" fill="url(#lc)"/>'
b+=P("M540 180Q640 200 660 300L420 300Q440 200 540 180Z","#e2512f")+E(540,300,120,20,"#fff0b0")
# bench
b+=R(-20,1060,1120,66,"#c07a3d")+R(-20,1126,1120,900,"#6d3f1f")
b+=R(90,1190,410,260,"#83502a",10)+R(580,1190,410,260,"#83502a",10)+C(295,1310,22,"#e0b25d")+C(785,1310,22,"#e0b25d")
# monitor (generic, back cover off to the side)
b+=P("M250 640L610 640Q640 640 640 670L640 1000Q640 1030 610 1030L250 1030Q220 1030 220 1000L220 670Q220 640 250 640Z","#e9dcc0")
b+=R(262,684,336,262,"#0a2a18",34)+R(262,684,336,262,"url(#scan)",34,N,0)
for i,w in enumerate((150,210,90,180)): b+=R(296,722+i*42,w,16,"#59f08a",4,N,0)
b+=R(296,890,24,28,"#59f08a",0,N,0)+C(560,990,13,"#e2512f",K,6)+R(262,980,130,16,"#c4b491",6,K,5)+R(330,1030,200,32,"#cbbb98",4)
# open wooden case with circuit board
b+=P("M660 900L970 900L1000 1060L640 1060Z","#a8632f")+P("M684 916L948 916L970 1040L666 1040Z","#1e8a56",K,7)
for x,y,w,h in((712,936,70,30),(800,934,44,44),(866,936,60,24),(704,986,100,30),(826,996,50,26),(894,984,46,40)): b+=R(x,y,w,h,"#17120f",4,"#0c4a2c",3)
b+=P("M740 966L740 986M822 978L822 996M896 960L916 984M804 1000L826 1006",N,"#f0c752",5)
b+=P("M664 1000C610 960 700 860 640 830",N,K,16)+P("M664 1000C610 960 700 860 640 830",N,"#f0c752",7)
b+=P("M930 910C960 820 860 800 900 730",N,K,16)+P("M930 910C960 820 860 800 900 730",N,"#e2512f",7)
# soldering iron & screws
b+=P("M80 1040L190 1000",N,K,26)+P("M80 1040L150 1014",N,"#2f7fd0",13)+P("M150 1014L200 996",N,"#cfd8da",7)+P("M206 980q-14 -26 4 -46t0 -50",N,"#dfe9ea",6,'opacity=".8"')
out["jobs"]=wrap('<linearGradient id="lc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".62"/><stop offset="1" stop-color="#ffe9a0" stop-opacity=".12"/></linearGradient><pattern id="scan" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="3" fill="#000" opacity=".28"/></pattern>',b)
# ---------- 3. Leaning stack of books, reading glasses
b=R(0,0,W,H,"#1f7a5c",0,N,0)+rays(540,560,"#2a9270",16,.7)+R(0,0,W,1240,"url(#d)",0,N,0)
b+=R(-20,1180,1120,800,"#40210f")+R(-20,1180,1120,50,"#6a3a1c")
books=[(560,92,"#b3261e","#ffd35c"),(520,70,"#f2b632","#7a2418"),(570,104,"#24446e","#f6ecd6"),(480,64,"#e8dcc0","#b3261e"),(530,88,"#7b2d5b","#ffd35c"),(470,72,"#e2672f","#2b1a10"),(510,96,"#2f2a28","#e8b84a"),(440,66,"#3f9ec0","#fff4dc"),(470,80,"#b3261e","#f6ecd6")]
y=1180; offs=[0,16,-6,30,44,34,66,84,78]
for (w,h,c,a),o in zip(books,offs):
    y-=h; x=500-w/2+o
    b+=G(f"rotate({(o%7-3)*.7:.2f} 540 {y})",R(x,y,w,h,c,10)+P(f"M{x+w-4} {y+10}L{x+w-70} {y+10}Q{x+w-92} {y+h/2} {x+w-70} {y+h-10}L{x+w-4} {y+h-10}Z","#f8efda",K,6)+L(x+w-66,y+h*.38,x+w-10,y+h*.38,"#cdbd98",4)+L(x+w-68,y+h*.64,x+w-10,y+h*.64,"#cdbd98",4)+R(x+44,y+6,16,h-12,a,0,N,0)+R(x+72,y+6,8,h-12,a,0,N,0)+R(x+130,y+h*.36,w*.38,h*.24,a,4,N,0))
top=y
gx,gy=578,top-62
b+=P(f"M{gx-150} {gy-16}L{gx-206} {gy+46}M{gx+150} {gy-16}L{gx+210} {gy+40}",N,K,14)
b+=C(gx-82,gy,68,"#d9f2ff",K,17,'fill-opacity=".85"')+C(gx+82,gy,68,"#d9f2ff",K,17,'fill-opacity=".85"')+P(f"M{gx-18} {gy-14}Q{gx} {gy-34} {gx+18} {gy-14}",N,K,15)
b+=P(f"M{gx-116} {gy+14}L{gx-74} {gy-34}M{gx+48} {gy+14}L{gx+90} {gy-34}",N,"#fff",11)
# bookmark ribbon + mug
b+=G("translate(620 30)",P("M350 1100Q410 1100 406 1142Q402 1182 350 1178",N,K,24)+P("M350 1100Q410 1100 406 1142Q402 1182 350 1178",N,"#f6ecd6",9)+P("M226 1070L350 1070L342 1210L234 1210Z","#f6ecd6")+E(288,1070,62,14,"#5a2a16")+P("M268 1034q-14 -26 4 -46t0 -46M310 1034q-14 -26 4 -46t0 -46",N,"#e7fff5",7,'opacity=".8"'))
out["munger"]=wrap(dots("d","#0f5a41",.5),b)
# ---------- 4. Rocket on the pad at sunrise
b='<rect width="1080" height="1920" fill="url(#sky)"/>'+rays(540,980,"#ffd27a",26,.38)+C(540,980,300,"#ffe08a",N,0)+C(540,980,238,"#fff0b8",N,0)+'<rect width="1080" height="1150" fill="url(#d)"/>'
def cloud(x,y,s,c): return G(f"translate({x} {y}) scale({s})",P("M0 60Q-60 60 -56 14Q-50 -28 -4 -20Q14 -76 74 -56Q120 -92 156 -40Q216 -44 210 14Q208 60 160 60Z",c,K,8))
b+=cloud(170,420,.8,"#ffd9b8")+cloud(760,300,.72,"#ffc9a0")+cloud(800,640,.55,"#ffe3c4")
b+=P("M-20 1130L220 1060L420 1120L700 1050L1100 1130L1100 1940L-20 1940Z","#5b2a52")+P("M-20 1190L1100 1160L1100 1940L-20 1940Z","#341a3a")
# gantry
t=R(716,420,24,740,"#a5333a",0,K,7)+R(830,420,24,740,"#a5333a",0,K,7)
for i in range(7): t+=P(f"M730 {440+i*102}L842 {536+i*102}M842 {440+i*102}L730 {536+i*102}",N,K,14)+P(f"M730 {440+i*102}L842 {536+i*102}M842 {440+i*102}L730 {536+i*102}",N,"#d9525a",6)+L(728,438+i*102,842,438+i*102,K,9)
t+=R(610,560,120,22,"#d9525a",0,K,7)+R(610,820,120,22,"#d9525a",0,K,7)+L(785,420,785,340,K,9)+C(785,332,13,"#ff3b30",K,6)
b+=t
# rocket
b+=P("M440 900L330 1070L350 1130L446 1080Z","#e2442f")+P("M640 900L750 1070L730 1130L634 1080Z","#e2442f")
b+=P("M540 200C640 300 664 440 664 640L650 1090L430 1090L416 640C416 440 440 300 540 200Z","#fbf4e6",K,11)
b+=P("M540 200C590 250 622 310 640 380L440 380C458 310 490 250 540 200Z","#e2442f",K,10)
b+=P("M612 400C640 480 650 560 648 640L634 1084L590 1084L606 640C606 560 604 480 590 400Z","#dccfb8",N,0)
b+=C(540,520,62,"#2b6f9e",K,13)+P("M508 506Q520 480 548 476",N,"#bfe6ff",10)+C(540,680,36,"#2b6f9e",K,11)
b+=R(422,800,236,40,"#e2442f",0,K,8)+P("M540 900L560 1100L520 1100Z","#e2442f",K,9)
b+=P("M450 1090L630 1090L664 1160L416 1160Z","#4b4450")
b+=R(330,1160,560,54,"#8a7d92",6)+R(380,1214,460,70,"#6a5d74",0)
for x,y,s,c in((190,1190,1.15,"#fff3e2"),(620,1200,1.2,"#ffe6cc"),(360,1236,1.35,"#fffaf0"),(60,1270,1.1,"#ffe6cc"),(760,1280,1.2,"#fff3e2")): b+=cloud(x,y,s,c)
out["musk"]=wrap('<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3f86"/><stop offset=".22" stop-color="#b5507f"/><stop offset=".42" stop-color="#ff8a4a"/><stop offset=".6" stop-color="#ffc05a"/></linearGradient>'+dots("d","#7a2a5a",.22),b)
# ---------- 5. Steel furnace, ladle, sparks
b=R(0,0,W,H,"#2a0f12",0,N,0)
for i in range(4):
    x=150+i*200
    b+=P(f"M{x} 470L{x} 270Q{x+80} 170 {x+160} 270L{x+160} 470Z","#6e1f1a",K,10)+L(x+80,215,x+80,470,K,7)+L(x,340,x+160,340,K,7)
b+=C(600,820,640,"url(#glow)",N,0)
b+=R(-20,120,1120,44,"#4b2a26")
for i in range(14): b+=C(30+i*80,142,7,"#17120f",N,0)
# chains + ladle (tilted)
b+=R(330,150,130,50,"#8a4a30")+L(372,200,372,420,K,20)+L(372,200,372,420,"#c98a58",8,'stroke-dasharray="14 12"')+L(420,200,420,420,K,20)+L(420,200,420,420,"#c98a58",8,'stroke-dasharray="14 12"')
lad=P("M210 420L590 420L540 760Q400 810 260 760Z","#6b5a58",K,12)+P("M226 520L575 520M240 620L560 620",N,K,8)+P("M500 430L574 430L532 752L480 768Z","#8d7a76",N,0)+E(400,420,190,40,"#ffb52e",K,12)+E(400,418,150,24,"#fff2a0",N,0)
for x in(270,340,410,480): lad+=C(x,570,8,K,N,0)
lad+=P("M560 400L640 396L612 450L580 470Z","#6b5a58",K,10)
b+=P("M600 500C690 540 690 700 690 1080L752 1080C756 700 760 520 672 486Z","#ff9b1a",K,10)+P("M636 508C716 560 714 720 712 1080L730 1080C734 720 736 556 664 502Z","#fff2a0",N,0)
b+=G("rotate(24 400 560)",lad)
# mould / furnace mouth
b+=P("M560 1080L880 1080L850 1290L590 1290Z","#54403e",K,12)+E(720,1080,160,34,"#ff9b1a",K,12)+E(720,1078,118,18,"#fff2a0",N,0)
b+=R(-20,1280,1120,700,"#1b0a0c")+R(-20,1280,1120,46,"#5a2a22")
for i in range(12): b+=P(f"M{-10+i*100} 1326l50 -46h46l-50 46Z","#f0b429",N,0)
random.seed(11)
for i in range(74):
    a=random.uniform(-math.pi*1.02,math.pi*.02); r=random.uniform(120,560); x=720+r*math.cos(a); y=1060+r*math.sin(a)*.95
    if y<200: continue
    l=random.uniform(14,54); c=random.choice(["#fff2a0","#ffd34a","#ff9b1a","#ff6a1a"])
    b+=L(x,y,x+l*math.cos(a),y+l*math.sin(a),c,random.choice([5,7,9]))
for i in range(12):
    a=random.uniform(-math.pi,0); r=random.uniform(170,430); x=720+r*math.cos(a); y=1050+r*math.sin(a); q=random.uniform(12,24)
    b+=P(f"M{x} {y-q}L{x+q*.28} {y-q*.28}L{x+q} {y}L{x+q*.28} {y+q*.28}L{x} {y+q}L{x-q*.28} {y+q*.28}L{x-q} {y}L{x-q*.28} {y-q*.28}Z","#fff7c8",N,0)
out["carnegie"]=wrap('<radialGradient id="glow"><stop offset="0" stop-color="#ff9a2e" stop-opacity=".95"/><stop offset=".45" stop-color="#d8431c" stop-opacity=".6"/><stop offset="1" stop-color="#d8431c" stop-opacity="0"/></radialGradient>',b)
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br=p.chromium.launch(executable_path='/usr/bin/google-chrome'); pg=br.new_page(viewport={'width':W,'height':H})
    for k,v in out.items():
        open(f'/tmp/cov/{k}.svg','w').write(v); pg.set_content(f'<body style="margin:0">{v}</body>'); pg.screenshot(path=f'/tmp/cov/cover-{k}.jpg',type='jpeg',quality=84)
    br.close()
