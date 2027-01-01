/* Accounts: one login, the same Satsang on every phone. FB holds the project's web settings (these are public, not a password; firestore.rules keeps each person's data private). */
{
const FB={apiKey:"AIzaSyBUuQ_knu8rIdMz_ONbw9MB99t5bfnhrWg",authDomain:"satsang-18c65.firebaseapp.com",projectId:"satsang-18c65",appId:"1:932337739165:web:e5ac24817f375ad728fb74"}; /*__FB__*/
const FBV="https://www.gstatic.com/firebasejs/10.12.5/";
const KEYS=["ask","who","bag","stop","tot","marks","liked","saved","miss","ever","seen","hist","asked","tests","q","test","memstart"],P="satsang.";
const get=(k,d)=>{try{const v=localStorage.getItem(P+k);return v===null?d:JSON.parse(v)??d}catch{return d}};
const put=(k,v)=>{try{localStorage.setItem(P+k,JSON.stringify(v))}catch{}};
const now=()=>Date.now();
/* ---------- What is kept, and how two phones are joined. Nothing liked or saved on either phone is lost. ----------
   Likes, saves and missed lessons carry the time of the last tap: +time = on, -time = off. The latest tap wins, item by item. */
const LISTS={liked:()=>get("liked",[]),saved:()=>get("saved",[]),mb:()=>get("miss",{}).b||[],ms:()=>get("miss",{}).s||[],mm:()=>get("miss",{}).m||[],mh:()=>get("miss",{}).h||[]};
function local(){
  const m=get("meta",{}),t=now();
  for(const n in LISTS){const L=m[n]=m[n]||{},cur=LISTS[n]();cur.forEach((k,i)=>{if(!(L[k]>0))L[k]=t-i});for(const k in L)if(L[k]>0&&!cur.includes(k))L[k]=-t}
  for(const n of ["q","test"]){const s=JSON.stringify(get(n,null)),o=m["_"+n];if(!o||o[0]!==s)m["_"+n]=[s,s==="null"||(!o&&n==="q"&&/^\{("\w":\[\],?)*\}$/.test(s))||(!o&&n==="test"&&/^\{("\w":null,?)*\}$/.test(s))?0:t]}
  put("meta",m);
  const seen=get("seen",{m:"",k:[]});
  return{liked:m.liked,saved:m.saved,mb:m.mb,ms:m.ms,mm:m.mm,mh:m.mh,ever:get("ever",[]),seen,hist:get("hist",{}),asked:get("asked",[]),tests:{b:0,s:0,m:0,h:0,...get("tests",{})},q:m._q,test:m._test,mem:get("memstart",{m:"",d:1}),metals:localStorage.getItem(P+"metals")==="1"};
}
const uni=(a,b)=>[...new Set([...(a||[]),...(b||[])])];
const mon=m=>{const[y,n]=String(m||"0-0").split("-").map(Number);return y*12+n};
function merge(a,b){
  if(!a)return b;if(!b)return a;const o={};
  for(const n in LISTS){o[n]={...(a[n]||{})};for(const k in b[n]||{})if(!(Math.abs(o[n][k]||0)>=Math.abs(b[n][k])))o[n][k]=b[n][k]}
  o.metals=!!(a.metals||b.metals);o.ever=uni(a.ever,b.ever);o.asked=uni(a.asked,b.asked);
  const d=mon(a.seen&&a.seen.m)-mon(b.seen&&b.seen.m);
  o.seen=d>0?a.seen:d<0?b.seen:{m:a.seen.m,k:uni(a.seen.k,b.seen.k)};
  const e=mon(a.mem&&a.mem.m)-mon(b.mem&&b.mem.m);o.mem=e>0?a.mem:e<0?b.mem:{m:a.mem.m,d:Math.min(a.mem.d,b.mem.d)};
  o.hist={...(a.hist||{})};for(const k in b.hist||{}){const x=o.hist[k],y=b.hist[k];if(!x||y.at>x.at||(y.at===x.at&&y.v>x.v))o.hist[k]=y}
  o.tests={};for(const k of ["b","s","m","h"])o.tests[k]=Math.max((a.tests||{})[k]||0,(b.tests||{})[k]||0);
  for(const n of ["q","test"])o[n]=!a[n]?b[n]:!b[n]?a[n]:b[n][1]>a[n][1]?b[n]:a[n];
  return o;
}
function write(s){
  const on=L=>Object.keys(L||{}).filter(k=>L[k]>0).sort((x,y)=>L[y]-L[x]);
  put("liked",on(s.liked));put("saved",on(s.saved));put("miss",{b:on(s.mb),s:on(s.ms),m:on(s.mm),h:on(s.mh)});put("ever",uni(s.ever,s.seen.k));put("seen",s.seen);put("hist",s.hist);put("asked",s.asked);put("tests",s.tests);put("memstart",s.mem);try{localStorage.setItem(P+"metals",s.metals?"1":"0")}catch{}
  for(const n of ["q","test"])if(s[n]&&s[n][0]&&s[n][0]!=="null")try{localStorage.setItem(P+n,s[n][0])}catch{}
  put("meta",{liked:s.liked,saved:s.saved,mb:s.mb,ms:s.ms,mm:s.mm||{},mh:s.mh||{},_q:s.q,_test:s.test});
}
const same=(a,b)=>JSON.stringify(norm(a))===JSON.stringify(norm(b));
const norm=s=>{if(!s)return null;const so=x=>Array.isArray(x)?x.slice().sort():x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,so(x[k])])):x;return so(s)};
/* Everything of the last person leaves the phone when they sign out, also the birthday highlights. */
function wipe(){for(const k of [...KEYS,"meta","me","uid","metals"])try{localStorage.removeItem(P+k)}catch{}}

/* ---------- Talking to the account ---------- */
let again=0,auth=null,db=null,user=null,busy=null,timer=0,off=null,pending=false,state="";
const doc=()=>db.collection("users").doc(user.uid).collection("satsang").doc("state");
async function sync(){
  if(!user)return false;if(busy){pending=true;return busy}
  busy=(async()=>{
    try{
      let joined;
      await db.runTransaction(async t=>{const r=await t.get(doc()),far=r.exists?JSON.parse(r.data().s):null;joined=merge(local(),far);if(!same(joined,far))t.set(doc(),{s:JSON.stringify(joined),t:now()})});
      const l=local();if(!same(merge(l,joined),l))incoming=joined;
      say("ok");return true;
    }catch(e){say("wait");clearTimeout(again);again=setTimeout(()=>{if(user&&!document.hidden)sync()},30000);return false}finally{busy=null;if(pending){pending=false;soon()}}
  })();
  return busy;
}
const soon=()=>{if(!user)return;clearTimeout(timer);timer=setTimeout(sync,4000)};
/* News from the other phone is put in place when nothing is being read: on the opening page, or when the app goes to the background. */
let incoming=null;
const idleNow=()=>!document.getElementById("home").classList.contains("gone")&&!document.querySelector(".acct.on");
function settleIn(){if(!incoming)return;write(merge(local(),incoming));incoming=null;location.reload()}
addEventListener("satsang",soon);
document.addEventListener("visibilitychange",()=>{if(document.hidden){clearTimeout(timer);if(user)sync();settleIn()}else if(user)sync().then(()=>{if(idleNow())settleIn()})});
addEventListener("online",()=>user&&sync());

/* ---------- What the founder sees: one small record per customer (people/<uid>): who they are, how much they use, where they stopped, how the tests go. ----------
   Counting happens on the phone; the sums are added to the account every few minutes and when the app is put away. Satsang is for 18 and over. Someone who asks us not to keep their activity: only email, name, age and topics. */
const TERMS="2027-01-01"; /* raise this when the terms change in a way that needs a new yes */
const FOUNDER="ePMTOxq1xBdi6MlYgNRnuUdkdoo2";
const isFounder=()=>!!user&&(user.uid===FOUNDER||user.uid===window.SATSANG_FOUNDER);
const TOPICS=[["b","Billionaires",1],["s","Yogis",1],["m","Motivation",1],["h","Health and fitness",1],["astro","Astrology"],["style","Beauty and fashion"]];
const dayKey=(d=new Date())=>d.getFullYear()+String(d.getMonth()+1).padStart(2,"0")+String(d.getDate()).padStart(2,"0");
const agent=()=>{const u=navigator.userAgent;return/iPhone|iPad/.test(u)||(/Mac/.test(u)&&navigator.maxTouchPoints>1)?"iPhone":/Android/.test(u)?"Android":"Computer"};
/* Which link or ad brought them: ...?from=instagram, or the ad's own utm_source. The first one counts. */
try{const q=new URLSearchParams(location.search),r=document.referrer,s=(q.get("from")||q.get("utm_source")||(/instagram/i.test(r+navigator.userAgent)?"instagram":/facebook|FBAN|FBAV/i.test(r+navigator.userAgent)?"facebook":"")).toLowerCase().replace(/[^a-z0-9_-]/g,"").slice(0,30);if(s&&!get("src",""))put("src",s)}catch{}
let who=get("who",null),bag=get("bag",{}),stopAt=get("stop",null),flying=false,lastPulse=0;
const YEAR=()=>new Date().getFullYear(),young=()=>!!(who&&who.born&&YEAR()-who.born<18),isKid=()=>!who||young()||!!who.quiet||!who.terms;
const mustAgree=()=>!who||!who.terms||who.terms<TERMS||!who.born||young();
const add=(k,n=1)=>{if(who&&isKid())return;bag[k]=(bag[k]||0)+n;put("bag",bag)};
window.PULSE=(k,v)=>{
  if(k==="at"){stopAt={...v,t:now()};put("stop",stopAt);return}
  if(k==="test"){add("asked",v.n);add("right",v.first);add("asked_"+v.m,v.n);add("right_"+v.m,v.first);if(v.skip)add("skips");else if(!isKid())put("marks",[...get("marks",[]),Math.round(100*v.first/v.n)].slice(-20));pulse();return}
  add(k);
};
/* Time counts only while a reel is on the screen and the phone is in use (touched in the last two minutes, or listening). */
let touch=now();for(const e of ["pointerdown","keydown","wheel"])addEventListener(e,()=>{touch=now()},{passive:true,capture:true});
setInterval(()=>{
  if(!user||document.getElementById("app").hidden||!document.getElementById("home").classList.contains("gone"))return;
  const hearing=typeof ear!=="undefined"&&ear;if((document.hidden||now()-touch>120000)&&!hearing)return;
  const m=typeof mode==="string"?mode:"b";add("sec",5);add("sec_"+(m==="saved"?"v":m),5);add("day."+dayKey(),5);if(hearing)add("sec_ear",5);
  if(now()-lastPulse>180000)pulse();
},5000);
const person=()=>db.collection("people").doc(user.uid);
async function pulse(){
  if(!user||!db||!who||!who.terms||young()||flying)return;flying=true; /* nothing is sent before the yes */lastPulse=now();
  const sent={...bag},inc=firebase.firestore.FieldValue.increment;
  const base={email:user.email||"",name:who.name||"",born:who.born||0,topics:who.topics||[],plat:agent(),src:get("src","")||"direct",joined:who.joined,last:now(),lastDay:dayKey(),terms:who.terms||"",termsAt:who.termsAt||0,quiet:!!who.quiet};
  if(who.note){base.note=who.note;base.noteAt=who.noteAt}
  let o=base;
  if(isKid()){o={...base,kid:young(),src:"",last:who.joined,lastDay:who.joined}}
  else{
    const ev=get("ever",[]),feedOf=k=>k[0]==="d"?((typeof item==="function"&&item(k))||{}).feed:k[0],T=get("tests",{b:0,s:0});
    o={...base,kid:false,reels_b:ev.filter(k=>feedOf(k)==="b").length,reels_s:ev.filter(k=>feedOf(k)==="s").length,reels_m:ev.filter(k=>feedOf(k)==="m").length,reels_h:ev.filter(k=>feedOf(k)==="h").length,likes:get("liked",[]).length,saves:get("saved",[]).length,tests:(T.b||0)+(T.s||0)+(T.m||0)+(T.h||0),app:matchMedia("(display-mode: standalone)").matches||navigator.standalone===true,marks:get("marks",[])};
    o.reels=o.reels_b+o.reels_s+o.reels_m+o.reels_h;const tot=get("tot",{asked:0,right:0,days:[]}),A=tot.asked+(sent.asked||0),R=tot.right+(sent.right||0),D=uni(tot.days,[dayKey()]);
    o.score=A?Math.round(100*R/A):-1;o.nd=D.length;
    if(stopAt){o.stop=String(stopAt.s||"").slice(0,160);o.stopFeed=stopAt.m||"";o.stopOn=stopAt.on||"reel"}
    for(const k in sent){if(k.startsWith("day.")){o.day=o.day||{};o.day[k.slice(4)]=inc(sent[k])}else o[k]=inc(sent[k])}
    o._t={asked:A,right:R,days:D};
  }
  const tot=o._t;delete o._t;
  try{await person().set(o,{merge:!isKid()});if(isKid())bag={};else for(const k in sent){bag[k]-=sent[k];if(!bag[k])delete bag[k]}put("bag",bag);if(tot)put("tot",tot)}catch{}
  flying=false;
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)pulse()});
/* The record as the account knows it; a new customer is asked who they are, once. */
async function meet(){
  try{const r=await person().get(),d=r.exists?r.data():null;
    if(d){who={name:d.name||"",born:d.born||0,topics:[...new Set((d.topics||[]).map(x=>x==="motiv"?"m":x==="health"?"h":x))],joined:d.joined||dayKey(),terms:d.terms||(who&&who.terms)||"",termsAt:d.termsAt||(who&&who.termsAt)||0,quiet:!!d.quiet,note:d.note||"",noteAt:d.noteAt||0};put("who",who);put("tot",{asked:d.asked||0,right:d.right||0,days:Object.keys(d.day||{})});if((d.marks||[]).length>get("marks",[]).length)put("marks",d.marks)}
    else if(!who){const f=get("fresh",null);if(!f)return false;
      who={name:"",born:f.born,topics:[],joined:dayKey(),terms:f.terms,termsAt:f.at};put("who",who);try{localStorage.removeItem(P+"fresh")}catch{}put("ask",1)}
  }catch{return true}
  add("opens");pulse();return true;
}

/* ---------- The sheet ---------- */
const el=document.createElement("div");el.className="acct";el.setAttribute("role","dialog");el.setAttribute("aria-label","Account");
const pill=document.createElement("button");pill.className="acctpill";
const say=s=>{state=s;const p=el.querySelector(".st");if(p)p.textContent=s==="ok"?"Everything is saved to your account ✓":s==="wait"?"Waiting for the internet. Nothing is lost.":"Saving…"};
const msg=t=>{const p=el.querySelector(".er");if(p)p.textContent=t};
const ERR=c=>/invalid-credential|wrong-password|user-not-found/.test(c)?"Email or password is wrong.":/email-already/.test(c)?"This email already has an account. Tap Sign in.":/weak-password/.test(c)?"Use at least 6 characters for the password.":/invalid-email/.test(c)?"That email doesn't look right.":/network/.test(c)?"No internet. Try again in a moment.":/too-many/.test(c)?"Too many tries. Wait a few minutes.":/recent-login/.test(c)?"For safety, sign out, sign in again and then delete.":"That didn't work. Try again.";
let step=null,newbie=false,making=false; /* step: null = the account, "agree" = age and terms, "about" = name and topics, "write" = a message to the founder */
const LEGAL='<a href="terms.html" target="_blank" rel="noopener">Terms</a> and the <a href="privacy.html" target="_blank" rel="noopener">Privacy note</a>';
const AGE='<input name="a" type="number" inputmode="numeric" min="1" max="120" placeholder="Your age" aria-label="Your age" required>';
const YES=`<label class="yes"><input type="checkbox" name="y"><span>I agree to the ${LEGAL}. Satsang keeps my reading and test activity with my account.</span></label>`;
function draw(){
  if(user&&step){({agree:drawAgree,about:drawAbout,write:drawWrite})[step]();return}
  pill.textContent=user?(user.email||"?")[0].toUpperCase():"Sign in";pill.setAttribute("aria-label",user?"Your account":"Sign in");pill.classList.toggle("own",!!user);
  const typed=!user&&el.querySelector("[name=e]")?el.querySelector("[name=e]").value:"";
  const mail='<input type="email" name="e" autocomplete="username" placeholder="Email" aria-label="Email" required>',pass=a=>`<input type="password" name="p" autocomplete="${a}" placeholder="Password (6 characters or more)" aria-label="Password" minlength="6" required>`;
  el.innerHTML=user?`<div class="box"><h2>Your account</h2><p class="em"></p><p class="st"></p><p class="nt">Sign in with this email on any phone and your likes, saves and tests are there.</p><button class="qn" data-x="close">Done</button>${isFounder()?`<button class="gbtn" data-x="founder">Founder dashboard</button>`:""}<button class="gbtn" data-x="invite">Invite a friend</button><button class="tx" data-x="about">Your details and topics</button><button class="tx" data-x="write">Write to us</button><button class="tx" data-x="out">Sign out</button><button class="tx" data-x="del">Delete my account and data</button><p class="nt sm lg">${LEGAL.replace(" and the "," · ")}</p><p class="er" role="status"></p></div>`
  :making?`<div class="box"><h2>Create your account</h2><p class="nt">Satsang is for people who are 18 or older.</p><form data-f="new" novalidate>${mail}${pass("new-password")}${AGE}${YES}<button class="qn" type="submit">Create account</button></form><button class="tx" data-x="old">I already have an account</button><p class="er" role="status"></p></div>`
  :`<div class="box"><h2>Welcome to Satsang</h2><p class="nt">Sign in once and stay signed in. Your likes, saves and tests are kept in your own account, and the reels follow your own taste, on any phone.</p><form>${mail}${pass("current-password")}<button class="qn" type="submit">Sign in</button></form><button class="gbtn" data-x="new">Create an account</button><button class="tx" data-x="forgot">Forgot password</button><p class="nt sm lg">${LEGAL.replace(" and the "," · ")}</p><p class="er" role="status"></p></div>`;
  if(user){el.querySelector(".em").textContent=user.email;say(state)}else if(typed)el.querySelector("[name=e]").value=typed;
}
/* Age and the yes to the terms. Gives back the year of birth, or nothing when it can't go on. */
function ageAndYes(f){
  const a=Math.floor(+f.a.value);
  if(!f.a.value||!(a>0&&a<=120)){msg("Enter your age.");f.a.focus();return 0}
  if(a<18){msg("Sorry, Satsang is only for people who are 18 or older.");return 0}
  if(!f.y.checked){msg("Please read and accept the Terms and the Privacy note.");return 0}
  return YEAR()-a;
}
/* For accounts made before there were terms, and again when the terms change. */
function drawAgree(){
  el.innerHTML=`<div class="box"><h2>Before you go on</h2><p class="nt">${who&&who.terms&&!young()?"Our terms have changed. Please read them.":"Satsang now has terms, and is for people who are 18 or older."}</p><form data-f="agree" novalidate>${AGE}${YES}<button class="qn" type="submit">Agree and continue</button></form><button class="tx" data-x="out">Sign out</button><button class="tx" data-x="del">Delete my account and data</button><p class="er" role="status"></p></div>`;
  if(who&&who.born&&!young())el.querySelector("form").a.value=YEAR()-who.born;
}
function saveAgree(f){
  const born=ageAndYes(f);if(!born)return;const was=who;
  who={name:"",topics:[],joined:dayKey(),...(who||{}),born,terms:TERMS,termsAt:now()};put("who",who);add("opens");pulse();
  if(!was){put("ask",1);newbie=true;step="about";draw()}else{step=null;draw();close()}
}
/* Who are you: asked once, every answer may be left out. The topics not yet here tell the founder what to add next. */
function drawAbout(){
  const w=who||{},pick=new Set(w.topics||[]);
  el.innerHTML=`<div class="box"><h2>${newbie?"One last thing":"Your details"}</h2><p class="nt">Tell us what you like, so Satsang can bring more of it.</p><form data-f="about"><input name="n" maxlength="60" autocomplete="given-name" placeholder="Your name" aria-label="Your name"><p class="nt">What do you want to see?</p><div class="tps">${TOPICS.map(([k,n,on])=>`<button type="button" class="tp" data-tp="${k}" aria-pressed="${pick.has(k)}">${n}${on?"":"<small>coming</small>"}</button>`).join("")}</div>${newbie?"":`<label class="yes"><input type="checkbox" name="k"${w.quiet?"":" checked"}><span>Let Satsang keep my activity (time, reels, tests) to improve the app. Without this, only your own likes, saves and tests are kept, for you.</span></label>`}<button class="qn" type="submit">${newbie?"Start":"Save"}</button></form><button class="tx" data-x="later">${newbie?"Skip":"Cancel"}</button><p class="er" role="status"></p></div>`;
  el.querySelector("form").n.value=w.name||"";
}
function saveAbout(f){
  if(f){who={...who,name:f.n.value.trim().slice(0,60),topics:[...el.querySelectorAll(".tp[aria-pressed=true]")].map(b=>b.dataset.tp),quiet:f.k?!f.k.checked:!!who.quiet};put("who",who);if(who.quiet){bag={};put("bag",bag);put("tot",{asked:0,right:0,days:[]})}pulse()}
  const n=newbie;newbie=false;step=null;put("ask",0);draw();if(n)close();
}
/* Questions and complaints: they stand in the founder's dashboard. */
function drawWrite(){el.innerHTML=`<div class="box"><h2>Write to us</h2><p class="nt">A question, an idea or a complaint. We answer by email, within 48 hours.</p><form data-f="write"><textarea name="t" maxlength="1000" rows="6" aria-label="Your message" placeholder="Your message" required></textarea><button class="qn" type="submit">Send</button></form><button class="tx" data-x="later">Cancel</button><p class="er" role="status"></p></div>`}
async function sendNote(f){
  const m=f.t.value.trim();if(!m||working)return;working=true;msg("Sending…");
  const at=now(),note=(new Date(at).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})+": "+m+(who.note?"\n\n"+who.note:"")).slice(0,4000);
  try{await Promise.race([person().set({email:user.email||"",name:who.name||"",topics:who.topics||[],joined:who.joined,note,noteAt:at},{merge:true}),new Promise((_,no)=>setTimeout(no,12000))]);who={...who,note,noteAt:at};put("who",who);step=null;draw();msg("Sent ✓ We'll answer by email.")}catch{msg("Not sent. Check the internet and try again.")}
  working=false;
}
const open=()=>{draw();el.classList.add("on")},close=()=>el.classList.remove("on");
let working=false;
async function enterWith(create){
  const f=el.querySelector("form"),e=f.e.value.trim(),p=f.p.value;if(working)return;
  if(!e||p.length<6){msg("Enter your email and a password of at least 6 characters.");return}
  if(!auth){msg("Still connecting. Try again in a moment.");return}
  if(create){const born=ageAndYes(f);if(!born)return;put("fresh",{born,terms:TERMS,at:now()})}
  working=true;msg("One moment…");
  try{await(create?auth.createUserWithEmailAndPassword(e,p):auth.signInWithEmailAndPassword(e,p))}catch(x){msg(ERR(x.code||""))}
  working=false;
}
el.addEventListener("submit",e=>{e.preventDefault();const f=e.target;({about:saveAbout,agree:saveAgree,write:sendNote})[f.dataset.f]?.(f);if(!f.dataset.f)enterWith(false);if(f.dataset.f==="new")enterWith(true)});
let sure=0;
el.addEventListener("click",async e=>{
  if(e.target===el){if(user&&step!=="agree"&&!newbie){step=null;close()}return}
  const tp=e.target.closest("[data-tp]");if(tp){tp.setAttribute("aria-pressed",tp.getAttribute("aria-pressed")!=="true");return}
  const b=e.target.closest("[data-x]");if(!b)return;const x=b.dataset.x;
  if(x==="close")close();
  if(x==="new"||x==="old"){making=x==="new";draw()}
  if(x==="later")saveAbout(null);
  if(x==="write"){step="write";draw()}
  if(x==="about"){step="about";draw()}
  if(x==="founder"){location.href="founder.html"}
  if(x==="invite"){const url=location.origin+location.pathname+"?from=friend",d={title:"Satsang",text:"Better than scrolling reels: ten minutes with great builders and yogis.",url};if(navigator.share)navigator.share(d).catch(()=>{});else try{await navigator.clipboard.writeText(url);msg("Link copied")}catch{msg(url)}}
  if(x==="forgot"){const m=el.querySelector("form").e.value.trim();if(!m){msg("Type your email above first.");return}try{await auth.sendPasswordResetEmail(m)}catch(z){if(/network|invalid-email/.test(z.code||"")){msg(ERR(z.code));return}}msg("If this email has an account, a link to set a new password is on its way.")}
  if(x==="out"){msg("Saving…");await pulse();if(!await sync()){msg("No internet, so your last taps aren't saved yet. Try again when you're online.");return}user=null;await auth.signOut();wipe();location.reload()}
  if(x==="del"){if(now()-sure>5000){sure=now();msg("Tap again to delete everything in this account. This can't be undone.");return}
    try{const u=auth.currentUser,s=await doc().get(),keep=s.exists?s.data():null;await doc().delete();await person().delete();try{await u.delete()}catch(z){if(keep)await doc().set(keep);throw z}user=null;wipe();location.reload()}catch(z){msg(ERR(z.code||""))}}
});
const js=u=>new Promise((ok,no)=>{const s=document.createElement("script");s.src=u;s.onload=ok;s.onerror=no;document.head.append(s)});
async function start(cfg){
  document.getElementById("home").append(pill);document.body.append(el);
  const uid=get("uid",null);if(uid)user={uid:uid.id,email:uid.email};draw();const known=!!user;user=null;
  pill.onclick=e=>{e.stopPropagation();open()};
  /* Log in first, then use. Someone who has signed in on this phone before goes straight in, also without internet. */
  if(!known)open();
  try{
    if(!window.firebase){await js(FBV+"firebase-app-compat.js");await Promise.all([js(FBV+"firebase-auth-compat.js"),js(FBV+"firebase-firestore-compat.js")])}
    firebase.initializeApp(cfg);auth=firebase.auth();db=firebase.firestore();
  }catch{setTimeout(()=>start2(cfg),15000);return}
  listen();
}
async function start2(cfg){if(auth)return;try{if(!window.firebase){await js(FBV+"firebase-app-compat.js");await Promise.all([js(FBV+"firebase-auth-compat.js"),js(FBV+"firebase-firestore-compat.js")])}firebase.initializeApp(cfg);auth=firebase.auth();db=firebase.firestore();listen()}catch{setTimeout(()=>start2(cfg),30000)}}
function listen(){
  auth.onAuthStateChanged(async u=>{
    const last=get("uid",null);
    if(!u){if(last){wipe();location.reload();return}user=null;draw();return}
    /* Another account than the last one on this phone: the last person's things must not flow into this one. */
    if(last&&last.id!==u.uid)wipe();
    const first=!last||last.id!==u.uid;user=u;put("uid",{id:u.uid,email:u.email});draw();
    if(first&&el.classList.contains("on"))msg("Bringing your Satsang…");
    if(last&&last.id!==u.uid){const r=await doc().get().catch(()=>null);if(r&&r.exists)write(JSON.parse(r.data().s));location.reload();return}
    await sync();
    const met=await meet();
    if(incoming&&(first||idleNow())){close();settleIn();return}
    if(get("ask",0)){newbie=true;step="about"}
    if(!met||(who&&mustAgree()))step="agree";
    if(step){draw();el.classList.add("on");return}
    if(first)close();
  });
}
window.SatsangSync={founder:isFounder,pulse,local,merge,write,same};
const cfg=window.SATSANG_FB||FB;if(cfg)start(cfg);
}
