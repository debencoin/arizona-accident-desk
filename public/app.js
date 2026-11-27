const el=id=>document.getElementById(id);
const deviceIsIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const text = 'Please call me about scheduling physical therapy with Fast Elite Rehabilitation.';
el('text-request').href = 'sms:+15205237779' + (deviceIsIOS ? '&' : '?') + 'body=' + encodeURIComponent(text);
let config;
const batch=crypto.randomUUID(), receipt=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');
async function post(path,body){const res=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await res.json();if(!res.ok)throw Error(data.error);return data;}
async function init(){config=await (await fetch('/api/config')).json();if(!config.live)return;
el('online').hidden=false;el('withdrawal').hidden=false;
el('mode').textContent='Choose who may receive your callback request.';
el('details').hidden=!config.live;el('first').required=el('phone').required=config.live;
for(const opt of config.options){const label=document.createElement('label'),box=document.createElement('input');label.className='option';box.type='checkbox';box.value=opt.r;label.append(box,document.createTextNode(opt.consent+(opt.r==='legal'&&config.firmContact?' Contact: '+config.firmContact:'')));el('choices').append(label);}
const area=location.pathname.slice(1);if(['pima','maricopa'].includes(area))el('county').value=area[0].toUpperCase()+area.slice(1);el('send').disabled=false;}
init().catch(()=>el('mode').textContent='Unable to load callback options. Please reload.');
el('intake').onsubmit=async e=>{e.preventDefault();const choices=[...document.querySelectorAll('input:checked')].map(x=>x.value);if(!choices.length){el('notice').textContent='Choose who may call you.';return;}el('send').disabled=true;
try{await post('request',{batch,receipt,name:el('first').value,phone:el('phone').value,county:el('county').value,choices,agreements:Object.fromEntries(config.options.filter(x=>choices.includes(x.r)).map(x=>[x.r,x.consent])),q:Object.fromEntries(['when','hurt','care','counsel'].map(k=>[k,el('q-'+k).value]).filter(([,v])=>v)),source:new URLSearchParams(location.search).get('utm_source')||'direct'});
el('intake').hidden=true;const code=document.createElement('code');code.textContent=receipt;el('notice').replaceChildren('Request received. Save your private withdrawal code: ',code);el('receipt').value=receipt;}catch(e){el('notice').textContent=e.message;el('send').disabled=false;}};
el('withdraw').onclick=async()=>{try{await post('withdraw',{receipt:el('receipt').value.trim()});el('result').textContent='Request withdrawn. Contact details removed from the desk.';}catch(e){el('result').textContent=e.message;}};
