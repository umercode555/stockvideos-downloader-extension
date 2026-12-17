/* v1.5 Top-right glowing status pill: shows background stock-video search progress on every extension page (finder, workspace, editor). */
(()=>{const st=document.createElement('style');st.textContent=`#bgPill{position:fixed;top:12px;right:14px;z-index:2147483647;pointer-events:none;display:none;align-items:center;gap:9px;padding:8px 14px;border-radius:999px;font:600 13px/1 system-ui,-apple-system,Segoe UI,sans-serif;color:#eaf6ff;background:rgba(18,26,48,.38);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(120,200,255,.55);box-shadow:0 0 16px rgba(80,170,255,.55),0 0 38px rgba(80,170,255,.25),inset 0 0 12px rgba(140,210,255,.18);text-shadow:0 0 8px rgba(120,200,255,.8);animation:bgGlow 2.2s ease-in-out infinite}
#bgPill.ok{border-color:rgba(110,240,170,.6);box-shadow:0 0 16px rgba(80,230,150,.55),0 0 38px rgba(80,230,150,.25),inset 0 0 12px rgba(140,255,200,.18);animation:none}
#bgPill i{width:9px;height:9px;border-radius:50%;background:#7fd0ff;box-shadow:0 0 10px #7fd0ff;animation:bgDot 1s ease-in-out infinite}#bgPill.ok i{background:#6ef0aa;box-shadow:0 0 10px #6ef0aa;animation:none}
#bgPill b{font-variant-numeric:tabular-nums;font-size:14px}#bgPill span{opacity:.8;font-variant-numeric:tabular-nums;font-weight:500}
@keyframes bgGlow{50%{box-shadow:0 0 22px rgba(80,170,255,.8),0 0 52px rgba(80,170,255,.4),inset 0 0 14px rgba(140,210,255,.28)}}@keyframes bgDot{50%{opacity:.35;transform:scale(.7)}}`;
document.head.appendChild(st);const el=document.createElement('div');el.id='bgPill';document.body.appendChild(el);let J=null;
const mm=s=>{s=Math.max(0,Math.round(s/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function draw(){const j=J;if(!j){el.style.display='none';return}const now=Date.now();
  if(j.state==='run'){const el_=now-j.t0,eta=j.done>1?el_/j.done*(j.total-j.done):0;el.className='';el.style.display='flex';
    el.innerHTML=`<i></i>Finding videos in background <b>${j.done}/${j.total}</b><span>${mm(el_)}${eta?' · ~'+mm(eta)+' left':''}${j.cool?' · waiting for site':''}</span>`}
  else if(j.state==='done'&&now-(j.t1||0)<6000){el.className='ok';el.style.display='flex';el.innerHTML=`<i></i>Videos found <b>${j.found}/${j.total}</b><span>${mm((j.t1||now)-j.t0)}</span>`}
  else el.style.display='none'}
chrome.storage.local.get('fndJob').then(s=>{J=s.fndJob||null;draw()});
chrome.storage.onChanged.addListener((c,a)=>{if(a==='local'&&c.fndJob){J=c.fndJob.newValue||null;draw()}});
setInterval(draw,1000)})();
