/* v1.5 Background keyword search runner. Lives in the service worker, so searches continue while you edit video.
   Page -> BSEARCH {jobs:[{id,q,site,force,tabs}]}. Results -> storage fndRes (same shape finder.js uses). Errors -> fndErr. Progress -> fndJob. */
const BGFREE=['Pexels','Pixabay','Mixkit','Coverr','Videezy','Vecteezy'],_bsl=ms=>new Promise(r=>setTimeout(r,ms));
const BG={run:false,q:[],job:null,cool:0,cn:0};let _bl=Promise.resolve();
const bgUpdate=fn=>{const p=_bl.then(async()=>{const s=await chrome.storage.local.get(['fndRes','fndErr']),o={res:s.fndRes||{},err:s.fndErr||{}};fn(o);await chrome.storage.local.set({fndRes:o.res,fndErr:o.err})});_bl=p.catch(()=>{});return p};
const bgJobSave=()=>{BG.job.jobs=BG.q.concat(BG.act||[]);BG.job.ids=BG.job.jobs.map(j=>j.id);return chrome.storage.local.set({fndJob:BG.job})};
async function bgPull(q,r,tabs){const lists=[],errs=[];
  for(const s of r.sites){if(r.sdone[s])continue;const pg=(r.pg[s]||0)+1;
    try{const items=await FINDER.search(s,q,r.sites.length>1?12:30,{tabs:!!tabs,page:pg});r.pg[s]=pg;const seen=new Set(r.items.map(i=>i.id)),fresh=items.filter(i=>!seen.has(i.id));if(!fresh.length)r.sdone[s]=true;lists.push(fresh)}
    catch(e){const m=e.message||'failed';errs.push(s+': '+m);if(/no page|HTTP 404/i.test(m))r.sdone[s]=true}}
  const added=[];for(let i=0;;i++){let any=false;for(const l of lists)if(l[i]){any=true;added.push(l[i])}if(!any)break}
  r.items.push(...added);r.done=r.sites.every(s=>r.sdone[s]);return{added:added.length,errs}}
async function bgOne(o,last){const q=o.q.trim(),k=o.site+'|'+q.toLowerCase(),bk=o.id+k;
  if(!o.force){const c=(await chrome.storage.local.get('fndRes')).fndRes||{};if(c[k]&&c[k].items&&c[k].items.length)return'skip'}
  const r={items:[],shown:10,pg:{},sdone:{},sites:o.site==='ALL'?[...BGFREE]:[o.site],done:false,ts:Date.now()};
  let out=await bgPull(q,r,o.tabs);if(!r.items.length&&out.errs.length){await _bsl(1500);out=await bgPull(q,r,o.tabs)}
  const em=out.errs.join(' · ');
  if(!r.items.length&&out.errs.length&&/429|503|403|too many/i.test(em)&&!last)return'throttled';
  await bgUpdate(d=>{delete d.err[bk];delete d.err['w:'+bk];
    if(r.items.length){d.res[k]=r;if(out.errs.length)d.err['w:'+bk]={id:o.id,k,m:em}}
    else d.err[bk]={id:o.id,k,m:em||'No results on '+(o.site==='ALL'?'any site':o.site)+' for “'+q+'”. Try other words.'}});
  return r.items.length?'ok':'empty'}
async function bgRun(){if(BG.run)return;BG.run=true;BG.act=[];const ka=setInterval(()=>chrome.runtime.getPlatformInfo(),20000);
  const worker=async()=>{for(;;){while(Date.now()<BG.cool&&BG.q.length){BG.job.cool=BG.cool;await bgJobSave();await _bsl(1000)}BG.job.cool=0;
    const o=BG.q.shift();if(!o)return;BG.act.push(o);let res;
    try{res=await bgOne(o,(o.tries||0)>=4)}catch(e){res='err';await bgUpdate(d=>{d.err[o.id+o.site+'|'+o.q.trim().toLowerCase()]={id:o.id,k:o.site+'|'+o.q.trim().toLowerCase(),m:e.message}})}
    BG.act=BG.act.filter(x=>x!==o);
    if(res==='throttled'){if(Date.now()>=BG.cool){BG.cool=Date.now()+Math.min(600000,45000*Math.pow(2,BG.cn));BG.cn++}o.tries=(o.tries||0)+1;BG.q.unshift(o);await bgJobSave();continue}
    BG.cn=0;BG.job.done++;if(res==='ok')BG.job.found++;await bgJobSave();await _bsl(150)}};
  try{await Promise.all([worker(),worker(),worker()])}
  finally{clearInterval(ka);BG.run=false;BG.act=[];BG.q=[];BG.job.state='done';BG.job.t1=Date.now();BG.job.cool=0;await bgJobSave()}}
function bgAdd(jobs){const have=new Set(BG.q.concat(BG.act||[]).map(j=>j.id));jobs=jobs.filter(j=>j&&j.id&&(j.q||'').trim()&&!have.has(j.id));if(!jobs.length)return 0;
  if(!BG.run||!BG.job||BG.job.state!=='run')BG.job={state:'run',total:0,done:0,found:0,t0:Date.now(),jobs:[],ids:[]};
  BG.job.total+=jobs.length;BG.q.push(...jobs);bgJobSave();bgRun();return jobs.length}
chrome.runtime.onMessage.addListener((m,s,send)=>{
  if(m.t==='BSEARCH'){send({ok:true,n:bgAdd(m.jobs||[])});return false}
  if(m.t==='BCANCEL'){BG.q=[];if(BG.job){BG.job.total=BG.job.done+(BG.act||[]).length;bgJobSave()}send({ok:true});return false}
  return false});
/* service worker restarted mid-run: resume remaining keywords */
chrome.storage.local.get('fndJob').then(({fndJob:j})=>{if(j&&j.state==='run'&&j.jobs&&j.jobs.length&&!BG.run){BG.job=j;BG.q=[...j.jobs];bgRun()}else if(j&&j.state==='run'){j.state='done';j.t1=Date.now();chrome.storage.local.set({fndJob:j})}});
