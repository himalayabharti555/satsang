/* Lists the reels that have no recording yet: node tools/voice.js > todo.json   (node tools/voice.js list writes voice/list.js) */
const fs=require("fs"),path=require("path"),vm=require("vm"),root=path.join(__dirname,"..");
const f=n=>fs.readFileSync(path.join(root,n),"utf8"),c={console,window:{}};vm.createContext(c);
vm.runInContext(f("data.js")+"\n"+f("data2.js")+"\n"+f("daily.js")+"\nthis.ALL=[...DAILY.slice().reverse(),...MOTIV,...HEALTH,...B,...S]",c);
const SAY=require("../say.js"),dir=path.join(root,"voice"),done=new Set(fs.readdirSync(dir).filter(x=>x.endsWith(".mp3")).map(x=>x.slice(0,-4)));
const need=new Map();for(const d of c.ALL){const L=SAY.lines(d);need.set(SAY.id(L),L.map(x=>[x.role,x.t,x.lang]))}
if(process.argv[2]==="list"){
  const p=path.join(dir,"times.json"),T=fs.existsSync(p)?JSON.parse(fs.readFileSync(p)):{};
  for(const x of fs.existsSync("out")?fs.readdirSync("out"):[])if(x.endsWith(".json"))Object.assign(T,JSON.parse(fs.readFileSync("out/"+x)));
  for(const k in T)if(!done.has(k)||!need.has(k))delete T[k];
  fs.writeFileSync(p,JSON.stringify(T));
  fs.writeFileSync(path.join(dir,"list.js"),"/* Recordings: when each line begins, in seconds. Made by tools/voice.py. */\nconst VOX="+JSON.stringify(T)+";\n");
  console.log(Object.keys(T).length+" of "+need.size+" recorded");
}else console.log(JSON.stringify([...need].filter(([k])=>!done.has(k))));
