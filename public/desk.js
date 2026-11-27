const el=id=>document.getElementById(id);
let token='',options=[];
async function api(path,body){const r=await fetch('/api/'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});const data=await r.json();if(!r.ok)throw Error(data.error);return data;}
function link(){el('link').value=location.origin+'/'+el('area').value.toLowerCase()+'?utm_source='+el('channel').value;}
el('area').onchange=el('channel').onchange=link;link();
fetch('/api/config').then(r=>r.json()).then(c=>{options=c.options;if(!c.live){el('login').hidden=true;el('hint').textContent='Callback requests currently go directly to the clinic by phone or text. The online queue is offline.';}});
async function refresh(){const rows=await api('queue');el('work').hidden=false;el('login').hidden=true;el('rows').replaceChildren();el('office').textContent=rows[0]?.recipient||'Partner queue';
const counts=new Map();
for(const r of rows){const group=r.county+' / '+r.source;
if(r.status!=='Withdrawn'){const c=counts.get(group)||[0,0];c[0]++;if(r.status==='Booked')c[1]++;counts.set(group,c);}
const item=document.createElement('div');item.className='entry';const title=document.createElement('strong');title.textContent=(r.name||'Withdrawn')+' · '+r.county;
const badge=document.createElement('span');badge.className='tier tier-'+String(r.tier||'Unscored').replace(/\W/g,'');badge.textContent=(r.tier||'Unscored')+(r.score!=null?' '+r.score:'');
const wait=Math.round((Date.now()-r.created)/60000);const age=document.createElement('span');age.className='wait'+(r.status==='New'&&wait>5?' late':'');age.textContent=r.status==='New'?'waiting '+(wait<60?wait+' min':Math.round(wait/60)+' h'):'';
const labels={when:{'7d':'last 7 days','30d':'last 30 days','6m':'last 6 months',older:'6+ months ago'},hurt:{yes:'in pain',unsure:'unsure if hurt',no:'not hurting'},care:{none:'no care yet',er:'ER/urgent care',other:'other provider'},counsel:{no:'no lawyer',yes:'has lawyer'}};
const answers=Object.entries(r.answers||{}).map(([k,v])=>labels[k]?.[v]).filter(Boolean).join(' · ');
const rt=r.responded?' · first action in '+Math.max(0,Math.round((r.responded-r.created)/60000))+' min':'';age.textContent+=rt;item.append(title,' ',badge,' ',age,document.createElement('br'),document.createTextNode([r.phone,r.source,new Date(r.created).toLocaleString()].filter(Boolean).join(' · ')));if(answers){const small=document.createElement('div');small.className='small';small.textContent=answers;item.append(small);}
if(r.status!=='Withdrawn'){const select=document.createElement('select');select.setAttribute('aria-label','Callback status');for(const stage of ['New','Contacted','Booked','Consulted','Signed','Closed'])select.add(new Option(stage,stage,false,stage===r.status));select.onchange=async()=>{try{await api('stage',{id:r.id,status:select.value});await refresh();}catch(e){el('msg').textContent=e.message;select.value=r.status;}};item.append(select);}el('rows').append(item);}
el('metrics').replaceChildren();
const live=rows.filter(r=>r.status!=='Withdrawn');
const times=live.filter(r=>r.responded).map(r=>(r.responded-r.created)/60000).sort((a,b)=>a-b);
const med=times.length?times[Math.floor(times.length/2)]:null;
const within5=times.length?Math.round(100*times.filter(t=>t<=5).length/times.length):null;
const stageCounts=Object.fromEntries(['New','Contacted','Booked','Consulted','Signed','Closed'].map(s=>[s,live.filter(r=>r.status===s).length]));
const summary=document.createElement('p');summary.className='small';
summary.textContent='Response: '+(med==null?'no responses yet':'median '+med.toFixed(1)+' min · '+within5+'% within 5 min')+' · Funnel: '+Object.entries(stageCounts).map(([s,n])=>s+' '+n).join(' → ');
el('metrics').append(summary);for(const [group,[n,b]] of counts){const p=document.createElement('p');p.textContent=group+' — '+n+' requests · '+b+' currently booked';el('metrics').append(p);}
if(!rows.length)el('rows').textContent='No callbacks requested yet.';if(!counts.size)el('metrics').textContent='No active requests.';}
el('login').onsubmit=async e=>{e.preventDefault();token=el('key').value;try{await refresh();el('key').value='';el('msg').textContent='';}catch(e){el('msg').textContent=e.message;}};
el('logout').onclick=()=>location.reload();el('refresh').onclick=()=>refresh().catch(e=>el('msg').textContent=e.message);
setInterval(()=>{if(token&&!el('work').hidden)refresh().catch(()=>{});},60000);
el('brief').onclick=async()=>{try{const b=await api('brief',{});el('advice').textContent=b.mode+' · '+b.brief;}catch(e){el('advice').textContent=e.message;}};
