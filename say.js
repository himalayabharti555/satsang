/* What is read aloud, line by line. Used by the app and by the recorder (tools/voice.js), so that the recording and the screen always agree. */
const SAY=(()=>{
  const UNIT={K:"thousand",M:"million",B:"billion"};
  const cash=name=>(_,n,to,u)=>n+(to?" to "+to:"")+(u?" "+(UNIT[u]||u):"")+" "+name;
  const say=t=>String(t)
    .replace(/₹\s?(\d[\d,]*(?:\.\d+)?)(?:\s?[–-]\s?₹?(\d[\d,]*(?:\.\d+)?))?(?:\s?(lakh crore|lakh|crore|trillion|billion|million|[KMB])\b)?/g,cash("rupees"))
    .replace(/\$\s?(\d[\d,]*(?:\.\d+)?)(?:\s?[–-]\s?\$?(\d[\d,]*(?:\.\d+)?))?(?:\s?(trillion|billion|million|[KMB])\b)?/g,cash("dollars"))
    .replace(/(\d[\d,.]*)\+/g,"more than $1").replace(/~\s?/g,"about ").replace(/\s?→\s?/g," to ").replace(/\s?×\s?/g," times ").replace(/\s?÷\s?/g," divided by ").replace(/\s?≈\s?/g," is about ").replace(/\s=\s/g," equals ").replace(/\s−\s/g," minus ").replace(/−(\d)/g,"minus $1").replace(/\s\+\s/g," plus ").replace(/\s@\s/g," at ")
    .replace(/(\d)\s?[–-]\s?(\d)/g,"$1 to $2").replace(/\s[—–]\s/g,", ").replace(/ · /g,", ").replace(/\bMT\b/g,"metric tonnes").replace(/\bMt\b/g,"million tonnes").replace(/[“”"↓✓]/g,"").replace(/\s+/g," ").replace(/([.!?])\.+/g,"$1").trim();
  const SCRIPT=[[/[\u0900-\u097F]/,"hi-IN"],[/[\u0A00-\u0A7F]/,"pa-IN"],[/[\u0B80-\u0BFF]/,"ta-IN"],[/[\u0980-\u09FF]/,"bn-IN"],[/[\u0A80-\u0AFF]/,"gu-IN"],[/[\u0C80-\u0CFF]/,"kn-IN"],[/[\u0C00-\u0C7F]/,"te-IN"],[/[\u0600-\u06FF]/,"ar-SA"],[/[\u0590-\u05FF]/,"he-IL"],[/[\u4E00-\u9FFF]/,"zh-CN"]];
  /* Whole sentences; joined together they give back exactly the text on the screen. */
  const ABBR=/(?:^|[\s("“])(?:[A-Z]|Mr|Mrs|Ms|Dr|St|Prof|Sr|Jr|vs|No|Rs|approx|Inc|Ltd|Co|e\.g|i\.e|U\.S|U\.K|c|ch|v)\.$/;
  function split(t){
    const out=[];let a=0,m;const re=/[.!?…]["”’')]*\s+(?=["“‘'(₹$~A-Z0-9])/g;t=String(t);
    while((m=re.exec(t))){const e=m.index+m[0].length;if(ABBR.test(t.slice(a,m.index+1)))continue;out.push(t.slice(a,e));a=e}
    if(a<t.length)out.push(t.slice(a));
    const j=[];for(const s of out){const p=j.length-1;if(p>=0&&(s.trim().length<24||j[p].trim().length<24))j[p]+=s;else j.push(s)}
    return j;
  }
  /* role = the part of the card, n = which one of them, show = as it stands on the screen (empty: the whole part lights up). */
  function lines(d){
    const L=[],en=(role,n,t)=>{if(t)L.push({role,n,show:"",t:say(t),lang:"en-IN"})},text=(role,n,t)=>{if(t)for(const s of split(t))L.push({role,n,show:s,t:say(s),lang:"en-IN"})};
    const dot=t=>/[.!?]$/.test(t)?t:t+".";
    if(d.page){
      en("h2",0,dot(d.title));en("src",0,dot(d.who+". "+d.book));
      d.body.forEach((x,i)=>text("bd",i,x));text("quote",0,d.quote);
      (d.facts||[]).forEach((f,i)=>en("fact",i,f[0]+": "+dot(String(f[1]))));
    }else{
      if(d.orig){const s=SCRIPT.find(x=>x[0].test(d.orig));if(s)L.push({role:"orig",n:0,show:"",t:d.orig.replace(/\s*[।॥|]+\s*/g,". ").replace(/\s+/g," ").trim(),lang:s[1]})}
      text("q",0,d.q);en("id",0,dot(d.who+(d.ctx?". "+d.ctx:"")));
    }
    if(d.take){en("lead",0,(d.daily&&/idea of the day$/i.test(d.kind)?"Next step":"Carry into today")+".");text("take",0,d.take)}
    return L.filter(x=>/[^\s.,;:!?]/.test(x.t));
  }
  /* The name of a recording comes from its words: if the text changes, a new recording is made. Raise V to record everything again. */
  const V="1";
  function id(L){let a=0xdeadbeef,b=0x41c6ce57;const s=V+"|"+L.map(x=>x.lang+x.t).join("|");for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
    a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)}
  return{say,split,lines,id};
})();
if(typeof module!=="undefined")module.exports=SAY;
