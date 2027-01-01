/* Lists the cases that still have no second version, the ones he is likeliest to meet first. Usage: node tools/next-versions.js 60 */
const fs=require("fs"),path=require("path"),r=f=>fs.readFileSync(path.join(__dirname,"..",f),"utf8");
const {B,S,MOTIV,HEALTH,DAILY,CASE,CASE2}=new Function(["data.js","data2.js","daily.js","quiz.js","quiz2.js"].map(r).join("\n")+";return {B,S,MOTIV,HEALTH,DAILY,CASE,CASE2}")();
const D={b:B,s:S,m:MOTIV,h:HEALTH,d:DAILY},h32=t=>{let h=2166136261;for(const c of t){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0};
const now=new Date(Date.now()+5.5*36e5),M=now.getUTCFullYear()+"-"+(now.getUTCMonth()+1),day=now.getUTCDate(),dim=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()+1,0)).getUTCDate();
const slot=(m,i)=>{const d=D[m][i];return 1+h32(M+"|"+(d.series?m+":s:"+d.series:m+":"+i))%dim};
const left=Object.keys(CASE).filter(k=>!CASE2[k]).map(k=>{const [m,i]=k.split(":");const s=m==="d"?day:slot(m,+i);return{k,m,i:+i,o:(s-day+dim)%dim,r:h32(M+"#"+k)}}).sort((a,b)=>a.o-b.o||a.r-b.r);
console.log(left.length+" cases still have no second version. Next:");
for(const x of left.slice(0,+process.argv[2]||60)){const d=D[x.m][x.i],c=CASE[x.k];console.log(`${x.k} [${(d.title||d.q).slice(0,70)}] ${c[0]} => ${c[1]} // ${c[5]}`)}
