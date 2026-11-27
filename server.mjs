import {getIncidents} from './incidents.mjs';
import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomBytes,randomUUID,createCipheriv,createDecipheriv,timingSafeEqual} from 'node:crypto';
import {readFileSync} from 'node:fs';

const env=process.env, live=env.INTAKE_MODE==='live';
const counties=['Pima','Maricopa'], channels=['direct','google','facebook','instagram','community','partner'];
const roles=['legal','pt'];
const firm=env.FIRM_NAME || '';
const recipients={legal:firm,pt:'Fast Elite Rehabilitation LLC'};
const keys={legal:env.LEGAL_KEY,pt:env.PT_KEY};
if(live && (!env.DATA_PATH?.startsWith('/') || !/^[a-f0-9]{64}$/i.test(env.DATA_KEY||'') || !keys.pt || keys.pt.length<32 || (firm && (!env.FIRM_CONTACT || !keys.legal || keys.legal.length<32 || keys.legal===keys.pt)))) throw Error('Incomplete live configuration. See README.');
const key=live?Buffer.from(env.DATA_KEY,'hex'):randomBytes(32);
const db=new DatabaseSync(live?env.DATA_PATH:':memory:');
db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS requests(id TEXT PRIMARY KEY, batch TEXT, role TEXT, recipient TEXT, county TEXT, source TEXT, created INTEGER, updated INTEGER, status TEXT, contact TEXT, consent TEXT, receipt TEXT, UNIQUE(batch,role));');
for(const col of ['score INTEGER','tier TEXT','responded INTEGER']){try{db.exec('ALTER TABLE requests ADD COLUMN '+col);}catch{}}
const stages=['New','Contacted','Booked','Consulted','Signed','Closed'];
const digest=s=>createHash('sha256').update(s).digest();
function encrypt(s){const iv=randomBytes(12), c=createCipheriv('aes-256-gcm',key,iv);const data=Buffer.concat([c.update(s,'utf8'),c.final()]);return Buffer.concat([iv,c.getAuthTag(),data]).toString('base64');}
function decrypt(s){const b=Buffer.from(s,'base64'),c=createDecipheriv('aes-256-gcm',key,b.subarray(0,12));c.setAuthTag(b.subarray(12,28));return Buffer.concat([c.update(b.subarray(28)),c.final()]).toString();}
const active=roles.filter(r=>recipients[r]);
const consent=r=>'I ask '+recipients[r]+' to receive my name, phone number, county and any optional answers I give below, and to call me about '+(r==='legal'?'a legal consultation.':'physical therapy scheduling.');
// Optional, visitor-supplied triage answers. Used only to order the callback queue (speed-to-lead), never to value a claim.
const questions={when:{'7d':35,'30d':25,'6m':10,older:0},hurt:{yes:30,unsure:15,no:0},care:{none:20,er:15,other:10},counsel:{no:15,yes:0}};
function triage(q,role){
 const a={};for(const [k,opts] of Object.entries(questions))if(q&&Object.hasOwn(opts,q[k]))a[k]=q[k];
 if(!Object.keys(a).length)return {a,score:null,tier:'Unscored'};
 if(role==='legal'&&a.counsel==='yes')return {a,score:0,tier:'Has counsel'};
 const score=Object.entries(questions).reduce((n,[k,opts])=>n+(a[k]?opts[a[k]]:0),0);
 return {a,score,tier:score>=70?'Hot':score>=40?'Warm':'Cool'};
}
const alertUrl=/^https:\/\//.test(env.ALERT_WEBHOOK_URL||'')?env.ALERT_WEBHOOK_URL:'';
// Staff alert carries no name, phone or answers: only that a callback is waiting.
function alertStaff(items){if(!alertUrl)return;fetch(alertUrl,{method:'POST',signal:AbortSignal.timeout(5000),headers:{'content-type':'application/json'},body:JSON.stringify({text:items.map(i=>'New '+i.tier+' callback request for '+i.recipient+' · '+i.county+' · '+i.source).join('\n'),items})}).catch(()=>{});}
function fail(status,message){throw Object.assign(Error(message),{status});}
const windows=new Map();
setInterval(()=>{for(const [k,v] of windows)if(Date.now()>v.until)windows.delete(k);},60000).unref();
function limit(k,n){let b=windows.get(k);if(!b||b.until<Date.now()){b={count:0,until:Date.now()+60000};windows.set(k,b);}if(++b.count>n)fail(429,'Please try again in a minute.');}
function roleFor(req){const token=(req.headers.authorization||'').replace(/^Bearer /,'');for(const r of active){if(keys[r] && timingSafeEqual(digest(keys[r]),digest(token)))return r;}fail(401,'Enter a valid workspace key.');}
function save(p){
 if(!live)fail(503,'Online intake is unavailable. Contact the clinic by phone.');
 if(!counties.includes(p.county)||!Array.isArray(p.choices)||!p.choices.length||p.choices.length>2||new Set(p.choices).size!==p.choices.length||p.choices.some(r=>!active.includes(r)||p.agreements?.[r]!==consent(r)))fail(400,'Check the county and callback permissions.');
 const name=String(p.name||'').trim(),phone=String(p.phone||'').replace(/[^0-9]/g,'');
 if(!name||name.length>80||!/^1?\d{10}$/.test(phone))fail(400,'Enter a first name and US callback number.');
 if(!/^[a-f0-9-]{36}$/i.test(p.batch||'')||!/^[a-f0-9]{64}$/.test(p.receipt||''))fail(400,'Reload the form to start again.');
 const receipt=digest(p.receipt).toString('hex'), now=Date.now(), source=channels.includes(p.source)?p.source:'direct';
 const previous=db.prepare('SELECT receipt FROM requests WHERE batch=?').get(p.batch);
 if(previous){if(previous.receipt!==receipt)fail(409,'Start a new request.');return;}
 const items=[];db.exec('BEGIN IMMEDIATE');try{
 for(const role of p.choices){const t=triage(p.q,role);items.push({recipient:recipients[role],county:p.county,source,tier:t.tier});db.prepare('INSERT INTO requests(id,batch,role,recipient,county,source,created,updated,status,contact,consent,receipt,score,tier) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(randomUUID(),p.batch,role,recipients[role],p.county,source,now,now,'New',encrypt(JSON.stringify({name,phone,answers:t.a})),consent(role),receipt,t.score,t.tier);}
 db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}
 alertStaff(items);
}
const coverageMap=readFileSync(new URL('./public/coverage.webp',import.meta.url));
const files=Object.fromEntries(['index.html','desk.html','app.js','desk.js','style.css','data.html','county-crashes.csv','pima-fars.csv','maricopa-fars.csv','incidents.js'].map(f=>[f,readFileSync(new URL('./public/'+f,import.meta.url),'utf8')]));
const server=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://localhost'),path=url.pathname;
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'");
 const json=(status,o)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(o));};
 try {
 if(req.method==='GET'){
 if(path==='/coverage.webp'){res.writeHead(200,{'Content-Type':'image/webp'});return res.end(coverageMap);}
 if(path==='/api/incidents')return json(200,await getIncidents());
 if(path==='/healthz')return json(200,{ok:true,mode:live?'live':'phone'});
 if(path==='/api/config')return json(200,{live,firmContact:env.FIRM_CONTACT||'',options:active.map(r=>({r,name:recipients[r],consent:consent(r)}))});
 if(path==='/api/queue'){const role=roleFor(req);const rows=db.prepare('SELECT id,recipient,county,source,created,responded,status,contact,score,tier FROM requests WHERE role=? AND recipient=? ORDER BY status=\'New\' DESC, coalesce(score,-1) DESC, created DESC').all(role,recipients[role]);return json(200,rows.map(({contact,...row})=>({...row,...(contact?JSON.parse(decrypt(contact)):{})})));}
 const f=({'/':'index.html','/pima':'index.html','/maricopa':'index.html','/desk':'desk.html','/data':'data.html','/county-crashes.csv':'county-crashes.csv','/pima-fars.csv':'pima-fars.csv','/maricopa-fars.csv':'maricopa-fars.csv','/incidents.js':'incidents.js','/app.js':'app.js','/desk.js':'desk.js','/style.css':'style.css'})[path];
 if(!f)return json(404,{error:'Page not found.'});const county=path==='/pima'?'Pima County':path==='/maricopa'?'Maricopa County':'Arizona';
 res.writeHead(200,{'Content-Type':f.endsWith('.csv')?'text/csv':f.endsWith('.js')?'text/javascript':f.endsWith('.css')?'text/css':'text/html; charset=utf-8'});return res.end(files[f].replaceAll('{{area}}',county));}
 if(req.method!=='POST')fail(405,'Method unavailable.');
 if(!req.headers['content-type']?.startsWith('application/json'))fail(415,'JSON required.');
 if(req.headers.origin && new URL(req.headers.origin).host!==req.headers.host)fail(403,'Origin mismatch.');
 limit(req.socket.remoteAddress,180);
 let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>6000)fail(413,'Request too large.');}
 let p;try{p=JSON.parse(body);}catch{fail(400,'Invalid request.');}if(!p||typeof p!=='object')fail(400,'Invalid request.');
 if(path==='/api/request'){save(p);return json(200,{ok:true});}
 if(path==='/api/withdraw'){if(typeof p.receipt!=='string'||p.receipt.length!==64)fail(400,'Invalid receipt.');let n=db.prepare("UPDATE requests SET status='Withdrawn',contact=NULL,score=NULL,tier=NULL,updated=? WHERE receipt=?").run(Date.now(),digest(p.receipt).toString('hex')).changes;if(!n)fail(404,'Receipt not found.');return json(200,{ok:true});}
 const role=roleFor(req);
 if(path==='/api/stage'){
 if(!stages.includes(p.status))fail(400,'Invalid status.');
 if(!db.prepare("UPDATE requests SET status=?,updated=?,responded=coalesce(responded,?) WHERE id=? AND role=? AND recipient=? AND status!='Withdrawn'").run(p.status,Date.now(),Date.now(),p.id,role,recipients[role]).changes)fail(409,'Request unavailable.');
 return json(200,{ok:true});}
 if(path==='/api/brief'){
 const rows=db.prepare('SELECT county,source,count(*) AS requests,sum(status=\'Booked\') AS booked FROM requests WHERE role=? AND recipient=? AND status!=\'Withdrawn\' GROUP BY county,source ORDER BY booked DESC,requests DESC').all(role,recipients[role]);
 const fallback=rows.length?'Review '+rows[0].county+' / '+rows[0].source+' first. Compare bookings with campaign spend before reallocating budget.':'Start one county-specific search campaign and track requested callbacks through booking.';
 if(!env.ANTHROPIC_API_KEY||!env.ANTHROPIC_MODEL)return json(200,{mode:'Rules-based brief',brief:fallback});
 limit('brief-'+role,3);
 const result=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal:AbortSignal.timeout(12000),headers:{'content-type':'application/json','anthropic-version':'2023-06-01','x-api-key':env.ANTHROPIC_API_KEY},body:JSON.stringify({model:env.ANTHROPIC_MODEL,max_tokens:350,messages:[{role:'user',content:'Using only these aggregate Arizona intake counts suggest one measurable outreach experiment. Do not infer spend, causation or personal traits. Briefly acknowledge limited sample sizes. '+JSON.stringify(rows)}]})});
 if(!result.ok)fail(502,'AI service unavailable.');return json(200,{mode:'Claude campaign brief',brief:(await result.json()).content.filter(x=>x.type==='text').map(x=>x.text).join(' ')});}
 fail(404,'Page not found.');
 }catch(e){json(e.status||500,{error:e.status?e.message:'Unable to complete this request.'});}
});
server.requestTimeout=20000;
server.listen(Number(env.PORT||3000),env.HOST||'0.0.0.0');
