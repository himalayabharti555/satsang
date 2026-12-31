/* Accounts: one login, the same Satsang on every phone. FB holds the project's web settings (these are public, not a password; firestore.rules keeps each person's data private). */
{
const FB={apiKey:"AIzaSyBUuQ_knu8rIdMz_ONbw9MB99t5bfnhrWg",authDomain:"satsang-18c65.firebaseapp.com",projectId:"satsang-18c65",appId:"1:932337739165:web:e5ac24817f375ad728fb74"}; /*__FB__*/
const FBV="https://www.gstatic.com/firebasejs/10.12.5/";
const KEYS=["liked","saved","miss","ever","seen","hist","asked","tests","q","test","memstart"],P="satsang.";
const get=(k,d)=>{try{const v=localStorage.getItem(P+k);return v===null?d:JSON.parse(v)??d}catch{return d}};
const put=(k,v)=>{try{localStorage.setItem(P+k,JSON.stringify(v))}catch{}};
const now=()=>Date.now();
/* ---------- What is kept, and how two phones are joined. Nothing liked or saved on either phone is lost. ----------
   Likes, saves and missed lessons carry the time of the last tap: +time = on, -time = off. The latest tap wins, item by item. */
const LISTS={liked:()=>get("liked",[]),saved:()=>get("saved",[]),mb:()=>get("miss",{}).b||[],ms:()=>get("miss",{}).s||[]};
function local(){
  const m=get("meta",{}),t=now();
  for(const n in LISTS){const L=m[n]=m[n]||{},cur=LISTS[n]();cur.forEach((k,i)=>{if(!(L[k]>0))L[k]=t-i});for(const k in L)if(L[k]>0&&!cur.includes(k))L[k]=-t}
  for(const n of ["q","test"]){const s=JSON.stringify(get(n,null)),o=m["_"+n];if(!o||o[0]!==s)m["_"+n]=[s,s==="null"||(!o&&n==="q"&&s==='{"b":[],"s":[]}')?0:t]}
  put("meta",m);
  const seen=get("seen",{m:"",k:[]});
  return{liked:m.liked,saved:m.saved,mb:m.mb,ms:m.ms,ever:get("ever",[]),seen,hist:get("hist",{}),asked:get("asked",[]),tests:get("tests",{b:0,s:0}),q:m._q,test:m._test,mem:get("memstart",{m:"",d:1}),metals:localStorage.getItem(P+"metals")==="1"};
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
  o.tests={b:Math.max(a.tests.b||0,b.tests.b||0),s:Math.max(a.tests.s||0,b.tests.s||0)};
  for(const n of ["q","test"])o[n]=!a[n]?b[n]:!b[n]?a[n]:b[n][1]>a[n][1]?b[n]:a[n];
  return o;
}
function write(s){
  const on=L=>Object.keys(L||{}).filter(k=>L[k]>0).sort((x,y)=>L[y]-L[x]);
  put("liked",on(s.liked));put("saved",on(s.saved));put("miss",{b:on(s.mb),s:on(s.ms)});put("ever",uni(s.ever,s.seen.k));put("seen",s.seen);put("hist",s.hist);put("asked",s.asked);put("tests",s.tests);put("memstart",s.mem);try{localStorage.setItem(P+"metals",s.metals?"1":"0")}catch{}
  for(const n of ["q","test"])if(s[n]&&s[n][0]&&s[n][0]!=="null")try{localStorage.setItem(P+n,s[n][0])}catch{}
  put("meta",{liked:s.liked,saved:s.saved,mb:s.mb,ms:s.ms,_q:s.q,_test:s.test});
}
const same=(a,b)=>JSON.stringify(norm(a))===JSON.stringify(norm(b));
const norm=s=>{if(!s)return null;const so=x=>Array.isArray(x)?x.slice().sort():x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,so(x[k])])):x;return so(s)};
/* Everything of the last person leaves the phone when they sign out, also the birthday highlights. */
function wipe(){for(const k of [...KEYS,"meta","me","uid","metals"])try{localStorage.removeItem(P+k)}catch{}}

/* ---------- Talking to the account ---------- */
let auth=null,db=null,user=null,busy=null,timer=0,off=null,pending=false,state="";
const doc=()=>db.collection("users").doc(user.uid).collection("satsang").doc("state");
async function sync(){
  if(!user)return false;if(busy){pending=true;return busy}
  busy=(async()=>{
    try{
      let joined;
      await db.runTransaction(async t=>{const r=await t.get(doc()),far=r.exists?JSON.parse(r.data().s):null;joined=merge(local(),far);if(!same(joined,far))t.set(doc(),{s:JSON.stringify(joined),t:now()})});
      const l=local();if(!same(merge(l,joined),l))incoming=joined;
      say("ok");return true;
    }catch(e){say("wait");return false}finally{busy=null;if(pending){pending=false;soon()}}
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

/* ---------- The sheet ---------- */
const el=document.createElement("div");el.className="acct";el.setAttribute("role","dialog");el.setAttribute("aria-label","Account");
const pill=document.createElement("button");pill.className="acctpill";
const say=s=>{state=s;const p=el.querySelector(".st");if(p)p.textContent=s==="ok"?"Everything is saved to your account ✓":s==="wait"?"Waiting for the internet. Nothing is lost.":"Saving…"};
const msg=t=>{const p=el.querySelector(".er");if(p)p.textContent=t};
const ERR=c=>/invalid-credential|wrong-password|user-not-found/.test(c)?"Email or password is wrong.":/email-already/.test(c)?"This email already has an account. Tap Sign in.":/weak-password/.test(c)?"Use at least 6 characters for the password.":/invalid-email/.test(c)?"That email doesn't look right.":/network/.test(c)?"No internet. Try again in a moment.":/too-many/.test(c)?"Too many tries. Wait a few minutes.":/recent-login/.test(c)?"For safety, sign out, sign in again and then delete.":"That didn't work. Try again.";
function draw(){
  pill.textContent=user?(user.email||"?")[0].toUpperCase():"Sign in";pill.setAttribute("aria-label",user?"Your account":"Sign in");pill.classList.toggle("own",!!user);
  el.innerHTML=user?`<div class="box"><h2>Your account</h2><p class="em"></p><p class="st"></p><p class="nt">Sign in with this email on any phone and your likes, saves and tests are there.</p><button class="qn" data-x="close">Done</button><button class="tx" data-x="out">Sign out</button><button class="tx" data-x="del">Delete my account and data</button><p class="er" role="status"></p></div>`
  :`<div class="box"><h2>Welcome to Satsang</h2><p class="nt">Sign in once and stay signed in. Your likes, saves and tests are kept in your own account, and the reels follow your own taste, on any phone.</p><form><input type="email" name="e" autocomplete="username" placeholder="Email" aria-label="Email" required><input type="password" name="p" autocomplete="current-password" placeholder="Password (6 characters or more)" aria-label="Password" minlength="6" required><button class="qn" type="submit">Sign in</button></form><button class="gbtn" data-x="new">Create an account</button><button class="tx" data-x="forgot">Forgot password</button><p class="er" role="status"></p></div>`;
  if(user){el.querySelector(".em").textContent=user.email;say(state)}
}
const open=()=>{draw();el.classList.add("on")},close=()=>el.classList.remove("on");
let working=false;
async function enterWith(create){
  const f=el.querySelector("form"),e=f.e.value.trim(),p=f.p.value;if(working)return;
  if(!e||p.length<6){msg("Enter your email and a password of at least 6 characters.");return}
  if(!auth){msg("Still connecting. Try again in a moment.");return}
  working=true;msg("One moment…");
  try{await(create?auth.createUserWithEmailAndPassword(e,p):auth.signInWithEmailAndPassword(e,p))}catch(x){msg(ERR(x.code||""))}
  working=false;
}
el.addEventListener("submit",e=>{e.preventDefault();enterWith(false)});
let sure=0;
el.addEventListener("click",async e=>{
  if(e.target===el){if(user)close();return}
  const b=e.target.closest("[data-x]");if(!b)return;const x=b.dataset.x;
  if(x==="close")close();
  if(x==="new")enterWith(true);
  if(x==="forgot"){const m=el.querySelector("form").e.value.trim();if(!m){msg("Type your email above first.");return}try{await auth.sendPasswordResetEmail(m)}catch(z){if(/network|invalid-email/.test(z.code||"")){msg(ERR(z.code));return}}msg("If this email has an account, a link to set a new password is on its way.")}
  if(x==="out"){msg("Saving…");if(!await sync()){msg("No internet, so your last taps aren't saved yet. Try again when you're online.");return}user=null;await auth.signOut();wipe();location.reload()}
  if(x==="del"){if(now()-sure>5000){sure=now();msg("Tap again to delete everything in this account. This can't be undone.");return}
    try{const u=auth.currentUser,s=await doc().get(),keep=s.exists?s.data():null;await doc().delete();try{await u.delete()}catch(z){if(keep)await doc().set(keep);throw z}user=null;wipe();location.reload()}catch(z){msg(ERR(z.code||""))}}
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
    if(incoming&&(first||idleNow())){close();settleIn();return}
    if(first)close();
  });
}
window.SatsangSync={local,merge,write,same};
const cfg=window.SATSANG_FB||FB;if(cfg)start(cfg);
}
